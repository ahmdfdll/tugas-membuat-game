const canvas = document.getElementById("stage");
const ctx = canvas.getContext("2d");

const playerImg = new Image();
playerImg.src = "hero.png";

const enemyImg = new Image();
enemyImg.src = "enemy.png";

const bulletImg = new Image();
bulletImg.src = "slash.png";

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playSlashSound(){
    const duration = 0.15;
    const bufferSize = audioCtx.sampleRate * duration;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);

    for(let i=0;i<bufferSize;i++){
        data[i]=(Math.random()*2-1)*(1-i/bufferSize);
    }

    const noise=audioCtx.createBufferSource();
    noise.buffer=buffer;

    const filter=audioCtx.createBiquadFilter();
    filter.type="highpass";
    filter.frequency.value=1000;

    const gainNoise=audioCtx.createGain();
    gainNoise.gain.setValueAtTime(0.3,audioCtx.currentTime);
    gainNoise.gain.exponentialRampToValueAtTime(0.001,audioCtx.currentTime+duration);

    noise.connect(filter);
    filter.connect(gainNoise);
    gainNoise.connect(audioCtx.destination);

    noise.start();
    noise.stop(audioCtx.currentTime+duration);
}

let gameActive=false;
let animationId=null;
let gameTimer=null;

let score=0;
let level=1;
let startTime=0;

let enemies=[];
let bullets=[];
let spawnTick=0;

let highScore=localStorage.getItem("neonHighScore")||0;

const player={
    x:365,
    y:420,
    w:70,
    h:70,
    speed:7
};

const keys={};

document.addEventListener("keydown",e=>{
    keys[e.key.toLowerCase()]=true;
    if(e.key==="Enter"&&gameActive){
        shoot();
        playSlashSound();
    }
});

document.addEventListener("keyup",e=>{
    keys[e.key.toLowerCase()]=false;
});

function shoot(){
    bullets.push({
        x:player.x+player.w/2-35,
        y:player.y,
        w:70,
        h:90
    });
}

function spawnEnemy(){
    enemies.push({
        x:Math.random()*(canvas.width-60),
        y:-80,
        w:70,
        h:70,
        speed:2+(level*0.7)
    });
}

function updateGame(){
    if(!gameActive)return;

    if(keys["a"]&&player.x>0) player.x-=player.speed;
    if(keys["d"]&&player.x<canvas.width-player.w) player.x+=player.speed;

    bullets.forEach((b,i)=>{
        b.y-=12;
        if(b.y<0) bullets.splice(i,1);
    });

    spawnTick++;
    if(spawnTick>Math.max(20,60-level*3)){
        spawnEnemy();
        spawnTick=0;
    }

    enemies.forEach((e,i)=>{
        e.y+=e.speed;

        if(
            e.x<player.x+player.w &&
            e.x+e.w>player.x &&
            e.y<player.y+player.h &&
            e.y+e.h>player.y
        ){
            endGame();
        }

        bullets.forEach((b,j)=>{
            if(
                b.x<e.x+e.w &&
                b.x+b.w>e.x &&
                b.y<e.y+e.h &&
                b.y+b.h>e.y
            ){
                enemies.splice(i,1);
                bullets.splice(j,1);
                score++;
                if(score%10===0) level++;
                updateUI();
            }
        });

        if(e.y>canvas.height) enemies.splice(i,1);
    });

    drawGame();
    animationId=requestAnimationFrame(updateGame);
}

function drawGame(){
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(playerImg,player.x,player.y,player.w,player.h);
    bullets.forEach(b=>ctx.drawImage(bulletImg,b.x,b.y,b.w,b.h));
    enemies.forEach(e=>ctx.drawImage(enemyImg,e.x,e.y,e.w,e.h));
}

function updateUI(){
    document.getElementById("scoreVal").innerText=score;
    document.getElementById("levelVal").innerText=level;
}

function updateTimer(){
    if(!gameActive)return;
    let surviveSeconds=Math.floor((Date.now()-startTime)/1000);
    document.getElementById("timeVal").innerText=surviveSeconds;
}

function start(){
    if(animationId) cancelAnimationFrame(animationId);
    if(gameTimer) clearInterval(gameTimer);

    score=0;
    level=1;
    enemies=[];
    bullets=[];
    spawnTick=0;
    player.x=365;

    startTime=Date.now();
    gameActive=true;

    document.getElementById("menu").classList.add("hidden");
    document.getElementById("finish").classList.add("hidden");

    updateUI();
    gameTimer=setInterval(updateTimer,1000);
    updateGame();
}

function endGame(){
    gameActive=false;
    cancelAnimationFrame(animationId);
    clearInterval(gameTimer);

    let surviveSeconds=Math.floor((Date.now()-startTime)/1000);

    if(score>highScore){
        highScore=score;
        localStorage.setItem("neonHighScore",highScore);
    }

    document.getElementById("finalScore").innerText=score;
    document.getElementById("surviveTime").innerText=surviveSeconds;
    document.getElementById("highScore").innerText=highScore;

    document.getElementById("finish").classList.remove("hidden");
}

document.getElementById("playBtn").addEventListener("click",start);
document.getElementById("retryBtn").addEventListener("click",start);
