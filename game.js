const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const livesEl = document.getElementById('lives');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');

let gameRunning = false;
let gamePaused = false;
let score = 0;
let lives = 3;

class Tank {
    constructor(x, y, color, isPlayer = false) {
        this.x = x;
        this.y = y;
        this.width = 40;
        this.height = 40;
        this.color = color;
        this.speed = 3;
        this.direction = 0;
        this.isPlayer = isPlayer;
        this.bullets = [];
        this.lastShot = 0;
    }

    draw() {
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        ctx.rotate(this.direction * Math.PI / 180);

        ctx.fillStyle = this.color;
        ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);

        ctx.fillStyle = '#333';
        ctx.fillRect(-this.width / 2 + 10, -5, this.width - 20, 10);

        ctx.fillStyle = '#555';
        ctx.fillRect(this.width / 2 - 5, -3, 15, 6);

        ctx.restore();
    }

    move(dx, dy) {
        this.x += dx;
        this.y += dy;

        this.x = Math.max(0, Math.min(canvas.width - this.width, this.x));
        this.y = Math.max(0, Math.min(canvas.height - this.height, this.y));

        if (dx !== 0 || dy !== 0) {
            this.direction = Math.atan2(dy, dx) * 180 / Math.PI;
        }
    }

    shoot() {
        const now = Date.now();
        if (now - this.lastShot < 500) return;

        this.lastShot = now;
        const angle = this.direction * Math.PI / 180;
        const bulletX = this.x + this.width / 2 + Math.cos(angle) * 30;
        const bulletY = this.y + this.height / 2 + Math.sin(angle) * 30;

        this.bullets.push(new Bullet(bulletX, bulletY, angle, this.isPlayer));
    }

    updateBullets() {
        this.bullets = this.bullets.filter(bullet => {
            bullet.update();
            bullet.draw();
            return bullet.active;
        });
    }
}

class Bullet {
    constructor(x, y, angle, isPlayerBullet) {
        this.x = x;
        this.y = y;
        this.radius = 5;
        this.speed = 7;
        this.angle = angle;
        this.vx = Math.cos(angle) * this.speed;
        this.vy = Math.sin(angle) * this.speed;
        this.active = true;
        this.isPlayerBullet = isPlayerBullet;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;

        if (this.x < 0 || this.x > canvas.width || this.y < 0 || this.y > canvas.height) {
            this.active = false;
        }
    }

    draw() {
        ctx.fillStyle = this.isPlayerBullet ? '#ffeb3b' : '#f44336';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
    }

    collidesWith(tank) {
        return this.x > tank.x && this.x < tank.x + tank.width &&
               this.y > tank.y && this.y < tank.y + tank.height;
    }
}

const player = new Tank(canvas.width / 2 - 20, canvas.height - 60, '#4CAF50', true);
let enemies = [];

const keys = {};

document.addEventListener('keydown', (e) => {
    keys[e.key.toLowerCase()] = true;
    if (e.key === ' ' && gameRunning && !gamePaused) {
        e.preventDefault();
        player.shoot();
    }
});

document.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
});

function spawnEnemy() {
    const x = Math.random() * (canvas.width - 40);
    enemies.push(new Tank(x, -40, '#e74c3c'));
}

function updatePlayer() {
    let dx = 0, dy = 0;

    if (keys['a']) dx -= player.speed;
    if (keys['d']) dx += player.speed;
    if (keys['w']) dy -= player.speed;
    if (keys['s']) dy += player.speed;

    if (dx !== 0 || dy !== 0) {
        player.move(dx, dy);
    }
}

function updateEnemies() {
    enemies.forEach((enemy, index) => {
        enemy.y += 1;

        if (Math.random() < 0.02) {
            enemy.shoot();
        }

        if (enemy.y > canvas.height) {
            enemies.splice(index, 1);
            lives--;
            livesEl.textContent = lives;
            if (lives <= 0) {
                gameOver();
            }
        }
    });
}

function checkCollisions() {
    player.bullets.forEach((bullet, bIndex) => {
        enemies.forEach((enemy, eIndex) => {
            if (bullet.collidesWith(enemy)) {
                player.bullets.splice(bIndex, 1);
                enemies.splice(eIndex, 1);
                score += 10;
                scoreEl.textContent = score;
            }
        });
    });

    enemies.forEach(enemy => {
        enemy.bullets.forEach((bullet, bIndex) => {
            if (bullet.collidesWith(player)) {
                enemy.bullets.splice(bIndex, 1);
                lives--;
                livesEl.textContent = lives;
                if (lives <= 0) {
                    gameOver();
                }
            }
        });
    });
}

function gameLoop() {
    if (!gameRunning || gamePaused) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    updatePlayer();
    updateEnemies();
    checkCollisions();

    player.draw();
    player.updateBullets();

    enemies.forEach(enemy => {
        enemy.draw();
        enemy.updateBullets();
    });

    requestAnimationFrame(gameLoop);
}

let enemySpawnInterval;

function startGame() {
    gameRunning = true;
    gamePaused = false;
    score = 0;
    lives = 3;
    enemies = [];
    player.x = canvas.width / 2 - 20;
    player.y = canvas.height - 60;
    player.bullets = [];

    scoreEl.textContent = score;
    livesEl.textContent = lives;
    startBtn.textContent = '重新开始';

    enemySpawnInterval = setInterval(spawnEnemy, 2000);
    gameLoop();
}

function togglePause() {
    if (!gameRunning) return;

    gamePaused = !gamePaused;
    pauseBtn.textContent = gamePaused ? '继续' : '暂停';

    if (!gamePaused) {
        gameLoop();
    }
}

function gameOver() {
    gameRunning = false;
    clearInterval(enemySpawnInterval);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = 'white';
    ctx.font = '48px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('游戏结束!', canvas.width / 2, canvas.height / 2 - 30);
    ctx.font = '24px Arial';
    ctx.fillText(`最终得分: ${score}`, canvas.width / 2, canvas.height / 2 + 20);
}

startBtn.addEventListener('click', startGame);
pauseBtn.addEventListener('click', togglePause);