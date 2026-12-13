// ==========================================
// 0A. ANTI-FORK / INTEGRITY GUARD MODULE
// ==========================================
class RobormerIntegrityGuard {
    constructor() {
        this.devOverride = false;
        this.locked = false;
        this.expectedSig = 'ROBORMER-CORE-V4';
    }

    computeScriptSignature() {
        const scripts = Array.from(document.querySelectorAll('script'));
        const totalLen = scripts.reduce((acc, s) => acc + (s.textContent ? s.textContent.length : 0), 0);
        return `${this.expectedSig}:${totalLen.toString(36).toUpperCase()}`;
    }

    evaluate() {
        const host = (window.location.hostname || '').toLowerCase();
        const path = (window.location.pathname || '').toLowerCase();
        const ref = (document.referrer || '').toLowerCase();
        const params = new URLSearchParams(window.location.search || '');
        const forkParam = params.get('fork') === '1' || params.get('clone') === '1' || params.get('unauth') === '1';

        const isLocalOrFile = !host || host === 'localhost' || host === '127.0.0.1' || window.location.protocol === 'file:';
        const isRecognizedSandbox = host.includes('usercontent.goog') || host.includes('claude') || host.includes('robormer') || host.includes('replit');
        const isSuspiciousGithubFork = (host.endsWith('.github.io') || ref.includes('github.com')) && !host.includes('robormer');

        const unauthorized = !this.devOverride && (forkParam || isSuspiciousGithubFork || (!isLocalOrFile && !isRecognizedSandbox));
        this.locked = unauthorized;

        const overlay = document.getElementById('fork-guard-overlay');
        const reasonEl = document.getElementById('fork-guard-reason');
        const metaEl = document.getElementById('fork-guard-meta');
        const statusEl = document.getElementById('guard-status-text');

        if (metaEl) {
            metaEl.innerHTML = `
                <div>HOST: <span class="text-sky-300">${host || 'file://local'}</span></div>
                <div>PATH: <span class="text-slate-200">${path || '/robormer.html'}</span></div>
                <div>SIG:  <span class="text-emerald-300">${this.computeScriptSignature()}</span></div>
            `;
        }

        if (unauthorized) {
            if (reasonEl) {
                reasonEl.textContent = forkParam
                    ? 'Unauthorized fork/clone query flag (?fork=1) detected on ROBORMER runtime.'
                    : 'Unrecognized host/mirror detected. ROBORMER anti-fork guard has engaged lockdown.';
            }
            if (overlay) overlay.classList.remove('hidden');
            if (statusEl) statusEl.textContent = 'LOCKED • Unauthorized origin detected';
        } else {
            if (overlay) overlay.classList.add('hidden');
            if (statusEl) {
                statusEl.textContent = this.devOverride
                    ? 'DEV OVERRIDE ACTIVE • Guard bypassed locally'
                    : 'VERIFIED • Origin & script check passed';
            }
        }
        return !this.locked;
    }

    triggerSimulatedLock() {
        this.devOverride = false;
        this.locked = true;
        const overlay = document.getElementById('fork-guard-overlay');
        const reasonEl = document.getElementById('fork-guard-reason');
        if (reasonEl) {
            reasonEl.textContent = 'Simulated Anti-Fork Lock triggered via Settings. Gameplay & input are frozen until Local Dev Override is clicked.';
        }
        this.evaluate();
        if (overlay) overlay.classList.remove('hidden');
    }

    enableDevOverride() {
        this.devOverride = true;
        this.evaluate();
    }
}
const integrityGuard = new RobormerIntegrityGuard();

// ==========================================
// 0AA-ARCADE. ROBORMER 1997 PIXEL 2D MINI-GAME
// ==========================================
class Robormer1997Arcade {
    constructor() {
        this.W = 256;
        this.H = 160;
        this.HOST_KEY = 'robormer_1997_hiscore_v1';

        this.hostEl = null;
        this.canvas = null;
        this.ctx = null;
        this.running = false;
        this.rafId = null;
        this.lastTime = 0;
        this.modeContext = 'loader';
        this.playerInteracted = false;
        this.snowballBonusGranted = false;

        this.hiScore = this.loadHiScore();
        this.input = { left: false, right: false, jump: false, dash: false, fire: false };
        this._boundKeyDown = null;
        this._boundKeyUp = null;
        this.initSprites();
        this.resetGameState(false);
    }

    loadHiScore() {
        try {
            return Math.max(0, parseInt(localStorage.getItem(this.HOST_KEY) || '0', 10) || 0);
        } catch (_) {
            return 0;
        }
    }

    saveHiScore() {
        try {
            localStorage.setItem(this.HOST_KEY, String(this.hiScore));
        } catch (_) {}
    }

    initSprites() {
        this.SPR_HERO_A = [
            '...1111...',
            '..113311..',
            '..111111..',
            '...2222...',
            '.4221122..',
            '.42233223.',
            '...2222...',
            '..22..22..',
            '..22..22..',
            '.11....11.'
        ];
        this.SPR_HERO_B = [
            '...1111...',
            '..113311..',
            '..111111..',
            '...2222...',
            '.4221122..',
            '.42233223.',
            '...2222...',
            '...2222...',
            '.22....22.',
            '.11....11.'
        ];
        this.SPR_BOT = [
            '..44444..',
            '.4223324.',
            '.4222224.',
            '442242244',
            '.2222222.',
            '..22.22..',
            '.44...44.'
        ];
        this.SPR_DRONE = [
            '.3..4..3.',
            '334444433',
            '..41114..',
            '.4433344.',
            '..4...4..'
        ];
        this.SPR_CORE = [
            '..44..',
            '.4114.',
            '413314',
            '413314',
            '.4114.',
            '..44..'
        ];
    }

    resetGameState(autoStart = true) {
        this.phase = autoStart ? 'PLAY' : 'TITLE';
        this.score = 0;
        this.wave = 1;
        this.lives = 3;
        this.elapsed = 0;
        this.snowballBonusGranted = false;

        this.hero = {
            x: 34, y: 110, vx: 0, vy: 0, w: 10, h: 10,
            facing: 1, grounded: false, jumpsLeft: 2,
            dashTimer: 0, dashCd: 0, fireCd: 0, invuln: 0, animTick: 0
        };

        this.platforms = [
            { x: 0, y: 142, w: 96, h: 18 },
            { x: 112, y: 142, w: 144, h: 18 },
            { x: 24, y: 110, w: 54, h: 6 },
            { x: 102, y: 92, w: 58, h: 6 },
            { x: 182, y: 112, w: 56, h: 6 }
        ];
        this.jumpPad = { x: 82, y: 138, w: 12, h: 4 };

        this.bullets = [];
        this.enemies = [];
        this.cores = [];
        this.particles = [];
        this.stars = Array.from({ length: 28 }, (_, i) => ({
            x: (i * 37) % this.W,
            y: 16 + ((i * 23) % 88),
            speed: 4 + (i % 3) * 3
        }));

        this.spawnWave(this.wave);
    }

    spawnWave(waveNum) {
        this.enemies = [];
        const botCount = Math.min(6, 2 + waveNum);
        for (let i = 0; i < botCount; i++) {
            const onUpper = i % 2 === 1;
            const plat = onUpper ? this.platforms[2 + (i % 3)] : this.platforms[1];
            const ex = plat.x + 12 + ((i * 29) % Math.max(16, plat.w - 24));
            this.enemies.push({
                kind: i % 3 === 2 ? 'drone' : 'bot',
                x: ex,
                y: onUpper && i % 3 === 2 ? plat.y - 26 : plat.y - 7,
                baseY: plat.y - 26,
                vx: (i % 2 === 0 ? 1 : -1) * (28 + Math.min(34, waveNum * 4)),
                w: 9,
                h: i % 3 === 2 ? 5 : 7,
                hp: waveNum >= 4 && i % 3 === 0 ? 2 : 1,
                minX: plat.x + 2,
                maxX: plat.x + plat.w - 11,
                phase: i * 1.1
            });
        }

        this.cores = [
            { x: 48, y: 98, collected: false },
            { x: 128, y: 80, collected: false },
            { x: 206, y: 100, collected: false }
        ];
    }

    mount(hostElement, modeContext = 'modal') {
        this.unmount();
        this.hostEl = hostElement;
        this.modeContext = modeContext;
        this.playerInteracted = false;

        this.hostEl.innerHTML = `
            <div class="arcade-1997-crt">
                <canvas id="robormer-1997-canvas" width="${this.W}" height="${this.H}" class="pixel-canvas-1997"></canvas>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:8px;">
                <div style="display:flex;gap:5px;">
                    <button type="button" data-rc97="left" class="arcade-pad-btn">◀</button>
                    <button type="button" data-rc97="right" class="arcade-pad-btn">▶</button>
                </div>
                <div style="display:flex;gap:5px;">
                    <button type="button" data-rc97="dash" class="arcade-pad-btn" style="border-color:rgba(168,85,247,0.6);color:#d8b4fe;">» DASH</button>
                    <button type="button" data-rc97="fire" class="arcade-pad-btn" style="border-color:rgba(245,158,11,0.7);color:#fcd34d;">⚡ FIRE</button>
                    <button type="button" data-rc97="jump" class="arcade-pad-btn" style="border-color:rgba(56,189,248,0.8);color:#7dd3fc;">▲ JUMP</button>
                </div>
            </div>
        `;

        this.canvas = this.hostEl.querySelector('#robormer-1997-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.ctx.imageSmoothingEnabled = false;

        this.resetGameState(modeContext === 'modal');
        this.bindInputs();

        this.running = true;
        this.lastTime = performance.now();
        const loop = (now) => {
            if (!this.running) return;
            const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
            this.lastTime = now;
            this.update(dt);
            this.render();
            this.rafId = requestAnimationFrame(loop);
        };
        this.rafId = requestAnimationFrame(loop);
    }

    unmount() {
        this.running = false;
        if (this.rafId !== null) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
        if (this._boundKeyDown) {
            window.removeEventListener('keydown', this._boundKeyDown, true);
            this._boundKeyDown = null;
        }
        if (this._boundKeyUp) {
            window.removeEventListener('keyup', this._boundKeyUp, true);
            this._boundKeyUp = null;
        }
        this.input = { left: false, right: false, jump: false, dash: false, fire: false };
        if (this.hostEl) {
            this.hostEl.innerHTML = '';
            this.hostEl = null;
        }
    }

    bindInputs() {
        const markInteract = () => {
            this.playerInteracted = true;
            if (this.phase === 'TITLE') {
                this.phase = 'PLAY';
                this.playRetroTone(520, 880, 0.12, 'square');
            } else if (this.phase === 'GAMEOVER') {
                this.resetGameState(true);
                this.playRetroTone(440, 880, 0.14, 'square');
            }
        };

        this.hostEl.querySelectorAll('[data-rc97]').forEach((btn) => {
            const key = btn.getAttribute('data-rc97');
            const press = (e) => {
                e.preventDefault();
                e.stopPropagation();
                markInteract();
                btn.classList.add('is-down');
                if (key === 'jump' && !this.input.jump) this.triggerJump();
                if (key === 'dash' && !this.input.dash) this.triggerDash();
                this.input[key] = true;
            };
            const release = (e) => {
                e.preventDefault();
                e.stopPropagation();
                btn.classList.remove('is-down');
                this.input[key] = false;
            };
            btn.addEventListener('touchstart', press, { passive: false });
            btn.addEventListener('touchend', release, { passive: false });
            btn.addEventListener('touchcancel', release);
            btn.addEventListener('mousedown', press);
            btn.addEventListener('mouseup', release);
            btn.addEventListener('mouseleave', release);
        });

        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            e.stopPropagation();
            markInteract();
            this.triggerFire();
        }, { passive: false });

        this.canvas.addEventListener('mousedown', (e) => {
            e.stopPropagation();
            markInteract();
            this.triggerFire();
        });

        this._boundKeyDown = (e) => {
            if (!this.running || (typeof integrityGuard !== 'undefined' && integrityGuard.locked)) return;
            const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
            if (tag === 'input' || tag === 'textarea') return;

            const c = e.code;
            if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space', 'KeyA', 'KeyD', 'KeyW', 'KeyF', 'KeyJ', 'ShiftLeft', 'ShiftRight'].includes(c)) {
                e.preventDefault();
                e.stopPropagation();
                markInteract();
            }
            if (c === 'ArrowLeft' || c === 'KeyA') this.input.left = true;
            if (c === 'ArrowRight' || c === 'KeyD') this.input.right = true;
            if (c === 'Space' || c === 'ArrowUp' || c === 'KeyW') {
                if (!this.input.jump) this.triggerJump();
                this.input.jump = true;
            }
            if (c === 'ShiftLeft' || c === 'ShiftRight') {
                if (!this.input.dash) this.triggerDash();
                this.input.dash = true;
            }
            if (c === 'KeyF' || c === 'KeyJ') this.input.fire = true;
        };

        this._boundKeyUp = (e) => {
            const c = e.code;
            if (c === 'ArrowLeft' || c === 'KeyA') this.input.left = false;
            if (c === 'ArrowRight' || c === 'KeyD') this.input.right = false;
            if (c === 'Space' || c === 'ArrowUp' || c === 'KeyW') this.input.jump = false;
            if (c === 'ShiftLeft' || c === 'ShiftRight') this.input.dash = false;
            if (c === 'KeyF' || c === 'KeyJ') this.input.fire = false;
        };

        window.addEventListener('keydown', this._boundKeyDown, true);
        window.addEventListener('keyup', this._boundKeyUp, true);
    }

    playRetroTone(f1, f2, dur, type = 'square') {
        if (typeof sfx !== 'undefined' && sfx && typeof sfx.tone === 'function') {
            sfx.tone(f1, f2, dur, type, 0.08);
        }
    }

    triggerJump() {
        if (this.phase !== 'PLAY') return;
        const h = this.hero;
        if (h.grounded) {
            h.vy = -182;
            h.grounded = false;
            h.jumpsLeft = 1;
            this.playRetroTone(240, 540, 0.11, 'square');
            this.spawnPixels(h.x + 5, h.y + 10, '#38bdf8', 5);
        } else if (h.jumpsLeft > 0) {
            h.vy = -165;
            h.jumpsLeft = 0;
            this.playRetroTone(360, 740, 0.12, 'triangle');
            this.spawnPixels(h.x + 5, h.y + 10, '#fbbf24', 6);
        }
    }

    triggerDash() {
        if (this.phase !== 'PLAY') return;
        const h = this.hero;
        if (h.dashCd <= 0 && h.dashTimer <= 0) {
            h.dashTimer = 0.16;
            h.dashCd = 0.65;
            h.invuln = Math.max(h.invuln, 0.22);
            this.playRetroTone(620, 180, 0.12, 'sawtooth');
            this.spawnPixels(h.x + 4, h.y + 5, '#c084fc', 8);
        }
    }

    triggerFire() {
        if (this.phase !== 'PLAY') return;
        const h = this.hero;
        if (h.fireCd > 0) return;
        h.fireCd = 0.18;
        this.bullets.push({
            x: h.facing > 0 ? h.x + h.w : h.x - 4,
            y: h.y + 5,
            vx: h.facing * 240,
            w: 4,
            h: 2,
            life: 1.2
        });
        this.playRetroTone(820, 260, 0.07, 'square');
    }

    spawnPixels(x, y, color, count) {
        for (let i = 0; i < count; i++) {
            this.particles.push({
                x, y,
                vx: (Math.random() - 0.5) * 90,
                vy: -20 - Math.random() * 65,
                color,
                life: 0.25 + Math.random() * 0.2
            });
        }
    }

    addScore(pts) {
        this.score += pts;
        if (this.score > this.hiScore) {
            this.hiScore = this.score;
            this.saveHiScore();
        }
    }

    update(dt) {
        this.elapsed += dt;
        for (const s of this.stars) {
            s.x -= s.speed * dt;
            if (s.x < 0) s.x = this.W - 1;
        }

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const pt = this.particles[i];
            pt.life -= dt;
            pt.vy += 180 * dt;
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            if (pt.life <= 0) this.particles.splice(i, 1);
        }

        if (this.phase !== 'PLAY') return;

        const h = this.hero;
        if (h.dashCd > 0) h.dashCd -= dt;
        if (h.fireCd > 0) h.fireCd -= dt;
        if (h.invuln > 0) h.invuln -= dt;

        if (this.input.fire) this.triggerFire();

        const moveDir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
        if (moveDir !== 0) h.facing = moveDir;

        if (h.dashTimer > 0) {
            h.dashTimer -= dt;
            h.vx = h.facing * 230;
            h.vy = 0;
            this.spawnPixels(h.x + 4, h.y + 6, '#38bdf8', 1);
        } else {
            h.vx = moveDir * 112;
            h.vy += 420 * dt;
        }

        if (Math.abs(h.vx) > 5 && h.grounded) h.animTick += dt * 10;

        const prevY = h.y;
        h.x = Math.max(0, Math.min(this.W - h.w, h.x + h.vx * dt));
        h.y += h.vy * dt;
        h.grounded = false;

        for (const p of this.platforms) {
            if (
                h.x + h.w > p.x &&
                h.x < p.x + p.w &&
                h.vy >= 0 &&
                prevY + h.h <= p.y + 4 &&
                h.y + h.h >= p.y
            ) {
                h.y = p.y - h.h;
                h.vy = 0;
                h.grounded = true;
                h.jumpsLeft = 2;
            }
        }

        const jp = this.jumpPad;
        if (h.x + h.w > jp.x && h.x < jp.x + jp.w && h.y + h.h >= jp.y && h.y <= jp.y + jp.h + 2) {
            h.vy = -245;
            h.grounded = false;
            h.jumpsLeft = 1;
            this.playRetroTone(260, 940, 0.16, 'triangle');
            this.spawnPixels(jp.x + 6, jp.y, '#fbbf24', 8);
        }

        if (h.y > this.H + 10) {
            this.damageHero();
            h.x = 34;
            h.y = 110;
            h.vx = 0;
            h.vy = 0;
        }

        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const b = this.bullets[i];
            b.life -= dt;
            b.x += b.vx * dt;
            let hit = b.life <= 0 || b.x < -8 || b.x > this.W + 8;

            if (!hit) {
                for (let j = this.enemies.length - 1; j >= 0; j--) {
                    const en = this.enemies[j];
                    if (b.x < en.x + en.w && b.x + b.w > en.x && b.y < en.y + en.h && b.y + b.h > en.y) {
                        hit = true;
                        en.hp--;
                        this.spawnPixels(en.x + 4, en.y + 4, '#fbbf24', 8);
                        if (en.hp <= 0) {
                            this.enemies.splice(j, 1);
                            this.addScore(100);
                            this.playRetroTone(420, 140, 0.11, 'square');
                        } else {
                            this.playRetroTone(300, 480, 0.06, 'square');
                        }
                        break;
                    }
                }
            }
            if (hit) this.bullets.splice(i, 1);
        }

        for (const c of this.cores) {
            if (c.collected) continue;
            if (h.x < c.x + 6 && h.x + h.w > c.x && h.y < c.y + 6 && h.y + h.h > c.y) {
                c.collected = true;
                this.addScore(50);
                this.playRetroTone(587, 987, 0.14, 'triangle');
                this.spawnPixels(c.x + 3, c.y + 3, '#fef08a', 7);
            }
        }

        for (const en of this.enemies) {
            if (en.kind === 'drone') {
                en.x += en.vx * dt;
                en.y = en.baseY + Math.sin(this.elapsed * 3.5 + en.phase) * 10;
            } else {
                en.x += en.vx * dt;
            }
            if (en.x <= en.minX || en.x >= en.maxX) en.vx *= -1;

            if (
                h.invuln <= 0 &&
                h.x + 1 < en.x + en.w &&
                h.x + h.w - 1 > en.x &&
                h.y + 1 < en.y + en.h &&
                h.y + h.h - 1 > en.y
            ) {
                this.damageHero();
            }
        }

        if (this.enemies.length === 0) {
            this.wave++;
            this.addScore(250);
            this.playRetroTone(523, 1046, 0.24, 'triangle');
            if (this.modeContext === 'modal' && !this.snowballBonusGranted && typeof awardSnowballs === 'function') {
                this.snowballBonusGranted = true;
                awardSnowballs(2, 'ROBORMER 1997 Wave Clear!');
            }
            this.spawnWave(this.wave);
        }
    }

    damageHero() {
        if (this.hero.invuln > 0 || this.phase !== 'PLAY') return;
        this.lives--;
        this.hero.invuln = 1.25;
        this.playRetroTone(180, 52, 0.22, 'sawtooth');
        this.spawnPixels(this.hero.x + 5, this.hero.y + 5, '#f43f5e', 12);
        if (this.lives <= 0) {
            this.phase = 'GAMEOVER';
        }
    }

    drawMatrix(matrix, x, y, flipX, palette) {
        const ctx = this.ctx;
        const rows = matrix.length;
        const cols = matrix[0].length;
        const px = Math.round(x);
        const py = Math.round(y);
        for (let r = 0; r < rows; r++) {
            const row = matrix[r];
            for (let c = 0; c < cols; c++) {
                const ch = row[c];
                if (ch === '.') continue;
                ctx.fillStyle = palette[ch] || '#ffffff';
                const drawCol = flipX ? (cols - 1 - c) : c;
                ctx.fillRect(px + drawCol, py + r, 1, 1);
            }
        }
    }

    render() {
        const ctx = this.ctx;
        if (!ctx) return;
        ctx.imageSmoothingEnabled = false;

        ctx.fillStyle = '#060916';
        ctx.fillRect(0, 0, this.W, this.H);

        ctx.fillStyle = '#7dd3fc';
        for (const s of this.stars) {
            ctx.fillRect(Math.round(s.x), Math.round(s.y), 1, 1);
        }

        const towers = [[12, 48, 20], [54, 62, 16], [108, 42, 24], [164, 58, 18], [218, 46, 22]];
        for (const [tx, th, tw] of towers) {
            ctx.fillStyle = '#0f1b38';
            ctx.fillRect(tx, 142 - th, tw, th);
            ctx.fillStyle = '#1e3a5f';
            for (let wy = 142 - th + 4; wy < 136; wy += 6) {
                ctx.fillRect(tx + 4, wy, 2, 2);
                ctx.fillRect(tx + tw - 6, wy, 2, 2);
            }
        }

        for (const p of this.platforms) {
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(p.x, p.y, p.w, p.h);
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(p.x, p.y, p.w, 1);
        }
        const jp = this.jumpPad;
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(jp.x, jp.y, jp.w, jp.h);
        ctx.fillStyle = Math.floor(this.elapsed * 8) % 2 === 0 ? '#fbbf24' : '#7dd3fc';
        ctx.fillRect(jp.x + 1, jp.y - 1, jp.w - 2, 1);

        const coreBob = Math.round(Math.sin(this.elapsed * 6) * 1.5);
        for (const c of this.cores) {
            if (c.collected) continue;
            this.drawMatrix(this.SPR_CORE, c.x, c.y + coreBob, false, {
                '1': '#fef08a', '3': '#38bdf8', '4': '#f59e0b'
            });
        }

        for (const en of this.enemies) {
            if (en.kind === 'drone') {
                this.drawMatrix(this.SPR_DRONE, en.x, en.y, en.vx < 0, {
                    '1': '#fdf4ff', '3': '#38bdf8', '4': '#d946ef'
                });
            } else {
                this.drawMatrix(this.SPR_BOT, en.x, en.y, en.vx < 0, {
                    '2': '#7f1d1d', '3': '#fbbf24', '4': '#f43f5e'
                });
            }
        }

        ctx.fillStyle = '#38bdf8';
        for (const b of this.bullets) {
            ctx.fillRect(Math.round(b.x), Math.round(b.y), b.w, b.h);
        }
        for (const pt of this.particles) {
            ctx.fillStyle = pt.color;
            ctx.fillRect(Math.round(pt.x), Math.round(pt.y), 1, 1);
        }

        const h = this.hero;
        if (h.invuln <= 0 || Math.floor(this.elapsed * 18) % 2 === 0) {
            const spr = (Math.floor(h.animTick) % 2 === 0 || !h.grounded) ? this.SPR_HERO_A : this.SPR_HERO_B;
            this.drawMatrix(spr, h.x, h.y, h.facing < 0, {
                '1': '#e2e8f0', '2': '#334155', '3': '#38bdf8', '4': '#fbbf24'
            });
        }

        ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
        ctx.fillRect(0, 0, this.W, 13);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(0, 13, this.W, 1);

        ctx.font = 'bold 7px monospace';
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(`SCR:${String(this.score).padStart(5, '0')}`, 5, 9);
        ctx.fillStyle = '#fbbf24';
        ctx.fillText(`HI:${String(this.hiScore).padStart(5, '0')}`, 76, 9);
        ctx.fillStyle = '#34d399';
        ctx.fillText(`WV:${this.wave}`, 152, 9);

        for (let i = 0; i < 3; i++) {
            ctx.fillStyle = i < this.lives ? '#f43f5e' : '#334155';
            ctx.fillRect(210 + i * 12, 4, 8, 5);
        }

        if (this.phase === 'TITLE') {
            ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
            ctx.fillRect(34, 42, 188, 66);
            ctx.strokeStyle = '#38bdf8';
            ctx.strokeRect(34.5, 42.5, 187, 65);
            ctx.font = 'bold 12px monospace';
            ctx.fillStyle = '#38bdf8';
            ctx.fillText('ROBORMER 1997', 74, 62);
            ctx.font = 'bold 7px monospace';
            ctx.fillStyle = '#fbbf24';
            ctx.fillText('MINI 2D ARCADE EDITION', 72, 76);
            ctx.fillStyle = Math.floor(this.elapsed * 3) % 2 === 0 ? '#ffffff' : '#94a3b8';
            ctx.fillText('PRESS FIRE / TAP TO START', 64, 94);
        } else if (this.phase === 'GAMEOVER') {
            ctx.fillStyle = 'rgba(2, 6, 23, 0.8)';
            ctx.fillRect(44, 48, 168, 56);
            ctx.strokeStyle = '#f43f5e';
            ctx.strokeRect(44.5, 48.5, 167, 55);
            ctx.font = 'bold 11px monospace';
            ctx.fillStyle = '#fb7185';
            ctx.fillText('GAME OVER', 94, 68);
            ctx.font = 'bold 7px monospace';
            ctx.fillStyle = '#e2e8f0';
            ctx.fillText(`FINAL:${this.score}  TAP TO RETRY`, 68, 86);
        }
    }
}

const arcade1997 = new Robormer1997Arcade();

// ==========================================
// 0AA-LOAD. MODEL LOADING SCREEN & N/bps TRACKER
// ==========================================
class RobormerModelLoaderUI {
    constructor() {
        this.overlay = null;
        this.labelEl = null;
        this.detailEl = null;
        this.percentEl = null;
        this.bytesEl = null;
        this.bpsEl = null;
        this.barFillEl = null;
        this.arcadeHostEl = null;
        this.enterBtnEl = null;

        this.active = false;
        this.readyToEnter = false;
        this.progress = 0;
        this.targetProgress = 0;
        this.loadedBytes = 0;
        this.totalBytes = 0;
        this.startTime = 0;
        this.lastSampleTime = 0;
        this.lastSampleBytes = 0;
        this.currentBps = 0;
        this.hideTimeout = null;
        this.rafId = null;

        this.ensureDOM();
    }

    ensureDOM() {
        if (this.overlay || typeof document === 'undefined' || !document.body) return;

        const style = document.createElement('style');
        style.id = 'robormer-model-loader-style';
        style.textContent = `
            #robormer-model-loader {
                position: fixed;
                inset: 0;
                z-index: 45;
                display: none;
                align-items: center;
                justify-content: center;
                padding: 16px;
                background: radial-gradient(circle at 50% 30%, rgba(14, 165, 233, 0.2), rgba(2, 6, 23, 0.96) 72%);
                backdrop-filter: blur(10px);
                font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
                color: #e2e8f0;
                transition: opacity 0.25s ease;
            }
            #robormer-model-loader.is-visible { display: flex; opacity: 1; }
            #robormer-model-loader.is-fading { opacity: 0; pointer-events: none; }
            .rml-card {
                width: 100%;
                max-width: 480px;
                background: rgba(15, 23, 42, 0.94);
                border: 1px solid rgba(56, 189, 248, 0.38);
                border-radius: 18px;
                padding: 16px 18px;
                box-shadow: 0 20px 50px rgba(0, 0, 0, 0.72), 0 0 28px rgba(14, 165, 233, 0.16);
            }
            .rml-header { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 4px; }
            .rml-title { font-size: 12px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: #38bdf8; }
            .rml-pct { font-size: 12px; font-weight: 800; color: #34d399; font-variant-numeric: tabular-nums; }
            .rml-detail { font-size: 11px; color: #94a3b8; margin-bottom: 10px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            .rml-track { width: 100%; height: 10px; border-radius: 999px; background: rgba(2, 6, 23, 0.9); border: 1px solid rgba(148, 163, 184, 0.25); overflow: hidden; }
            .rml-fill { height: 100%; width: 0%; border-radius: 999px; background: linear-gradient(90deg, #0284c7, #38bdf8, #34d399); transition: width 0.08s linear; }
            .rml-footer { display: flex; align-items: center; justify-content: space-between; margin-top: 8px; font-size: 11px; color: #cbd5e1; font-variant-numeric: tabular-nums; }
            .rml-bps-badge { padding: 2px 8px; border-radius: 6px; background: rgba(56, 189, 248, 0.12); border: 1px solid rgba(56, 189, 248, 0.3); color: #7dd3fc; font-weight: 700; }
            .rml-arcade-box { margin-top: 12px; padding-top: 10px; border-top: 1px solid rgba(71, 85, 105, 0.45); }
            .rml-enter-btn {
                margin-top: 10px; width: 100%; padding: 10px 14px; border-radius: 10px;
                border: 1px solid rgba(125, 211, 252, 0.4); background: rgba(30, 41, 59, 0.85);
                color: #94a3b8; font-weight: 800; font-size: 11px; letter-spacing: 0.1em; cursor: pointer;
            }
            .rml-enter-btn.is-ready {
                background: linear-gradient(135deg, #059669, #0284c7);
                border-color: #6ee7b7; color: #ffffff;
                box-shadow: 0 0 18px rgba(16, 185, 129, 0.45);
            }
        `;
        document.head.appendChild(style);

        const overlay = document.createElement('div');
        overlay.id = 'robormer-model-loader';
        overlay.setAttribute('aria-live', 'polite');
        overlay.innerHTML = `
            <div class="rml-card">
                <div class="rml-header">
                    <span id="rml-label" class="rml-title">LOADING MODEL</span>
                    <span id="rml-pct" class="rml-pct">0%</span>
                </div>
                <div id="rml-detail" class="rml-detail">Preparing assets...</div>
                <div class="rml-track"><div id="rml-fill" class="rml-fill"></div></div>
                <div class="rml-footer">
                    <span id="rml-bytes">0 / 0 B</span>
                    <span id="rml-bps" class="rml-bps-badge">0 B/s</span>
                </div>
                <div class="rml-arcade-box">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:10px;color:#fbbf24;font-weight:800;letter-spacing:0.08em;">
                        <span>PLAY WHILE LOADING: ROBORMER 1997</span>
                        <span style="color:#7dd3fc;">2D ARCADE</span>
                    </div>
                    <div id="rml-arcade-host"></div>
                </div>
                <button type="button" id="rml-enter-btn" class="rml-enter-btn">LOADING RIG... (PLAY 1997 OR WAIT)</button>
            </div>
        `;
        document.body.appendChild(overlay);

        this.overlay = overlay;
        this.labelEl = overlay.querySelector('#rml-label');
        this.detailEl = overlay.querySelector('#rml-detail');
        this.percentEl = overlay.querySelector('#rml-pct');
        this.bytesEl = overlay.querySelector('#rml-bytes');
        this.bpsEl = overlay.querySelector('#rml-bps');
        this.barFillEl = overlay.querySelector('#rml-fill');
        this.arcadeHostEl = overlay.querySelector('#rml-arcade-host');
        this.enterBtnEl = overlay.querySelector('#rml-enter-btn');

        this.enterBtnEl.addEventListener('click', () => {
            if (this.readyToEnter) this.dismiss();
        });
    }

    formatBps(bytesPerSec) {
        return `${Math.max(0, Math.round(bytesPerSec))} B/s`;
    }

    formatBytes(bytes) {
        return `${Math.max(0, Math.round(bytes))} B`;
    }

    start(label = 'LOADING MODEL', detail = 'Initializing 3D rig...', estimatedTotalBytes = 0) {
        if (typeof integrityGuard !== 'undefined' && integrityGuard.locked) {
            this.forceHide();
            return;
        }
        this.ensureDOM();
        if (this.hideTimeout) {
            clearTimeout(this.hideTimeout);
            this.hideTimeout = null;
        }

        const now = performance.now();
        this.active = true;
        this.readyToEnter = false;
        this.progress = 0;
        this.targetProgress = 0.05;
        this.loadedBytes = 0;
        this.totalBytes = Math.max(0, estimatedTotalBytes || 0);
        this.startTime = now;
        this.lastSampleTime = now;
        this.lastSampleBytes = 0;
        this.currentBps = 0;

        if (this.labelEl) this.labelEl.textContent = label;
        if (this.detailEl) this.detailEl.textContent = detail;
        if (this.enterBtnEl) {
            this.enterBtnEl.textContent = 'LOADING RIG... (PLAY ROBORMER 1997 WHILE WAITING)';
            this.enterBtnEl.classList.remove('is-ready');
        }
        if (this.overlay) {
            this.overlay.classList.remove('is-fading');
            this.overlay.classList.add('is-visible');
        }
        if (this.arcadeHostEl && !arcade1997.running) {
            arcade1997.mount(this.arcadeHostEl, 'loader');
        }
        this.render();
        this.startLoop();
    }

    updateProgress(loaded, total, detail = null) {
        if (typeof integrityGuard !== 'undefined' && integrityGuard.locked) return;
        this.ensureDOM();
        if (!this.active) {
            this.start('LOADING MODEL', detail || 'Streaming model data...', total || 0);
        }
        const now = performance.now();
        const safeLoaded = Math.max(0, Number(loaded) || 0);
        const safeTotal = Math.max(0, Number(total) || this.totalBytes || 0);

        if (safeTotal > 0) this.totalBytes = Math.max(this.totalBytes, safeTotal);
        if (safeLoaded > 0) this.loadedBytes = Math.max(this.loadedBytes, safeLoaded);

        const dtSec = Math.max(0.016, (now - this.lastSampleTime) / 1000);
        if (this.loadedBytes > this.lastSampleBytes) {
            const instantBps = (this.loadedBytes - this.lastSampleBytes) / dtSec;
            this.currentBps = this.currentBps > 0 ? (this.currentBps * 0.45 + instantBps * 0.55) : instantBps;
            this.lastSampleTime = now;
            this.lastSampleBytes = this.loadedBytes;
        } else if (now - this.lastSampleTime > 120) {
            this.currentBps *= 0.75;
            this.lastSampleTime = now;
        }

        if (this.totalBytes > 0) {
            this.targetProgress = Math.min(0.99, Math.max(this.targetProgress, this.loadedBytes / this.totalBytes));
        } else {
            this.targetProgress = Math.min(0.92, this.targetProgress + 0.08);
        }
        if (detail && this.detailEl) this.detailEl.textContent = detail;
    }

    finish(detail = 'Model ready') {
        this.ensureDOM();
        if (!this.active && !this.overlay?.classList.contains('is-visible')) return;

        if (this.totalBytes > 0 && this.loadedBytes < this.totalBytes) {
            this.loadedBytes = this.totalBytes;
        }
        if (this.detailEl) this.detailEl.textContent = detail;
        this.readyToEnter = true;
        this.targetProgress = 1;
        this.progress = 1;

        if (this.enterBtnEl) {
            this.enterBtnEl.textContent = '3D RIG READY — ENTER ROBORMER ▶';
            this.enterBtnEl.classList.add('is-ready');
        }
        this.render();
        this.stopLoop();

        if (!arcade1997.playerInteracted) {
            this.hideTimeout = setTimeout(() => {
                if (!arcade1997.playerInteracted) this.dismiss();
            }, 650);
        }
    }

    dismiss() {
        this.active = false;
        this.readyToEnter = false;
        this.stopLoop();
        if (this.hideTimeout) {
            clearTimeout(this.hideTimeout);
            this.hideTimeout = null;
        }
        if (arcade1997.modeContext === 'loader') arcade1997.unmount();

        if (this.overlay) {
            this.overlay.classList.add('is-fading');
            setTimeout(() => {
                if (!this.active && this.overlay) {
                    this.overlay.classList.remove('is-visible', 'is-fading');
                }
            }, 260);
        }
    }

    forceHide() {
        this.active = false;
        this.readyToEnter = false;
        this.stopLoop();
        if (arcade1997.modeContext === 'loader') arcade1997.unmount();
        if (this.overlay) {
            this.overlay.classList.remove('is-visible', 'is-fading');
        }
    }

    startLoop() {
        this.stopLoop();
        const step = () => {
            if (!this.active) return;
            const now = performance.now();
            if (now - this.lastSampleTime > 180) {
                this.currentBps *= 0.85;
                if (this.currentBps < 1) this.currentBps = 0;
            }
            if (this.totalBytes <= 0 && this.targetProgress < 0.88) {
                this.targetProgress = Math.min(0.88, this.targetProgress + 0.004);
            }
            this.progress += (this.targetProgress - this.progress) * 0.22;
            if (Math.abs(this.targetProgress - this.progress) < 0.002) {
                this.progress = this.targetProgress;
            }
            this.render();
            this.rafId = requestAnimationFrame(step);
        };
        this.rafId = requestAnimationFrame(step);
    }

    stopLoop() {
        if (this.rafId !== null) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
    }

    render() {
        const pct = Math.max(0, Math.min(100, Math.round(this.progress * 100)));
        if (this.percentEl) this.percentEl.textContent = `${pct}%`;
        if (this.barFillEl) this.barFillEl.style.width = `${(this.progress * 100).toFixed(1)}%`;
        if (this.bpsEl) this.bpsEl.textContent = this.formatBps(this.currentBps);
        if (this.bytesEl) {
            this.bytesEl.textContent = this.totalBytes > 0
                ? `${this.formatBytes(this.loadedBytes)} / ${this.formatBytes(this.totalBytes)}`
                : `${this.formatBytes(this.loadedBytes)} loaded`;
        }
    }
}

const modelLoaderUI = new RobormerModelLoaderUI();

// ==========================================
// 0AA. ACCOUNT (NO EMAIL REQUIRED), SNOWBALLS, SQUADS & EVENTS
// ==========================================
const DISCORD_SERVER_TEMPLATE_URL = 'https://discord.gg/REPLACE_WITH_YOUR_DISCORD_INVITE';
const VALID_DISCORD_CODES = {
    'RBRMR-SNOW12': 12,
    'SNOWBALL12': 12,
    'SQUAD12': 12
};

const gameProgression = {
    account: {
        username: 'guest_01',
        displayName: 'Guest Operative',
        email: '',
        verified: false,
        pendingCode: '',
        pendingEmail: '',
        pendingUsername: '',
        pendingDisplayName: ''
    },
    snowballs: 0,
    unlockedSkins: ['cyan', 'crimson', 'solar', 'emerald', 'violet', 'stealth'],
    snowThrowUnlockedForever: false,
    redeemedCodes: [],
    squad: {
        maxSize: 3,
        members: ['Operative-01']
    },
    serverMode: 'PUBLIC', // 'PUBLIC' | 'PRIVATE'
    creatorOneTimeInvite: '',
    consumedInvites: [],
    eventOverride: 'AUTO' // 'AUTO' | 'CHRISTMAS' | 'HALLOWEEN'
};

function loadProgressionState() {
    try {
        const raw = localStorage.getItem('robormer_prog_v4');
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed.account) Object.assign(gameProgression.account, parsed.account);
        if (typeof parsed.snowballs === 'number') gameProgression.snowballs = parsed.snowballs;
        if (Array.isArray(parsed.unlockedSkins)) {
            gameProgression.unlockedSkins = Array.from(new Set([...gameProgression.unlockedSkins, ...parsed.unlockedSkins]));
        }
        if (typeof parsed.snowThrowUnlockedForever === 'boolean') {
            gameProgression.snowThrowUnlockedForever = parsed.snowThrowUnlockedForever;
        }
        if (Array.isArray(parsed.redeemedCodes)) gameProgression.redeemedCodes = parsed.redeemedCodes;
        if (parsed.squad && Array.isArray(parsed.squad.members)) {
            gameProgression.squad.members = parsed.squad.members.slice(0, 3);
        }
        if (parsed.serverMode === 'PUBLIC' || parsed.serverMode === 'PRIVATE') {
            gameProgression.serverMode = parsed.serverMode;
        }
        if (typeof parsed.creatorOneTimeInvite === 'string') {
            gameProgression.creatorOneTimeInvite = parsed.creatorOneTimeInvite;
        }
        if (Array.isArray(parsed.consumedInvites)) {
            gameProgression.consumedInvites = parsed.consumedInvites;
        }
    } catch (_) {}
}

function saveProgressionState() {
    try {
        localStorage.setItem('robormer_prog_v4', JSON.stringify(gameProgression));
    } catch (_) {}
}

function getEffectiveSeasonalEvent() {
    if (gameProgression.eventOverride === 'CHRISTMAS') return 'CHRISTMAS';
    if (gameProgression.eventOverride === 'HALLOWEEN') return 'HALLOWEEN';

    const now = new Date();
    const month = now.getMonth();
    const day = now.getDate();

    if (month === 11 || (month === 0 && day === 1)) {
        return 'CHRISTMAS';
    }
    if (month === 9 && day >= 15) {
        return 'HALLOWEEN';
    }
    return 'NONE';
}

function awardSnowballs(amount, reason = '') {
    gameProgression.snowballs = Math.max(0, gameProgression.snowballs + amount);
    saveProgressionState();
    syncAllProgressionUI();
    if (amount > 0) {
        showToast(`+${amount} SNOWBALLS`, reason || 'Special currency added!');
    }
}

// ==========================================
// 0B. REAL MULTIPLAYER (BROADCASTCHANNEL + WEBSOCKET + SQUAD BOT)
// ==========================================
const SERVER_DIRECTORY = [
    { id: 'SRV-US-01', name: 'GRID ALPHA // PUBLIC', region: 'Global', room: 'RBRMR-01', mode: 'PUBLIC', ping: '24ms', maxPlayers: 3, map: 'Sector 01 Docks' },
    { id: 'SRV-EU-02', name: 'FOUNDRY RELAY // PUBLIC', region: 'Global', room: 'FOUNDRY-02', mode: 'PUBLIC', ping: '38ms', maxPlayers: 3, map: 'Sector 02 Foundry' },
    { id: 'SRV-SB-03', name: 'SNOWBALL ARENA // OPEN', region: 'Global', room: 'SNOW-03', mode: 'PUBLIC', ping: '31ms', maxPlayers: 3, map: 'Sky Sandbox' },
    { id: 'SRV-PV-09', name: 'BLACKSITE VAULT // PRIVATE', region: 'Invite', room: 'VAULT-09', mode: 'PRIVATE', ping: '19ms', maxPlayers: 3, map: 'Citadel Apex' }
];

class RobormerNetClient {
    constructor(onChat, onRosterUpdate, onRemoteState) {
        this.ws = null;
        this.channel = null;
        this.clientId = 'PLY-' + Math.random().toString(36).substring(2, 7).toUpperCase();
        this.transportLabel = 'LOCAL-TAB + SIM';
        this.joinedServer = false;
        this.url = 'wss://echo.websocket.events';
        this.room = 'RBRMR-01';
        this.callsign = 'Operative-01';
        this.onChat = onChat;
        this.onRosterUpdate = onRosterUpdate;
        this.onRemoteState = onRemoteState;
        this.remotePeers = new Map();
        this.botPhase = 0;
        this.lastBroadcastSent = 0;

        this.setupBroadcastChannel();
        this.initSimulatedPeer();
    }

    setupBroadcastChannel() {
        if (typeof BroadcastChannel !== 'undefined') {
            try {
                this.channel = new BroadcastChannel('robormer_live_grid_v1');
                this.channel.onmessage = (evt) => {
                    const pkt = evt.data;
                    if (!pkt || pkt.senderId === this.clientId) return;
                    if (pkt.room && pkt.room !== this.room) return;
                    if (!this.joinedServer) return;

                    if (pkt.type === 'hello' || pkt.type === 'state') {
                        const isNew = !this.remotePeers.has(pkt.senderId);
                        this.remotePeers.set(pkt.senderId, {
                            id: pkt.senderId,
                            callsign: pkt.callsign || 'Live-Player',
                            charId: pkt.charId || 'valkyrie',
                            accent: pkt.accent || 0x38bdf8,
                            pos: pkt.pos || { x: 2.5, y: 1.0, z: -2.0 },
                            rotY: pkt.rotY || 0,
                            anim: pkt.anim || 'Idle',
                            simulated: false,
                            liveTab: true,
                            lastSeen: performance.now()
                        });
                        if (isNew) {
                            this.onChat('LIVE-MP', `${pkt.callsign || 'A player'} joined room ${this.room}!`);
                        }
                        this.emitRoster();
                        if (this.onRemoteState) this.onRemoteState();
                    } else if (pkt.type === 'chat' && pkt.text) {
                        this.onChat(pkt.callsign || 'PEER', pkt.text);
                    } else if (pkt.type === 'bye') {
                        const peer = this.remotePeers.get(pkt.senderId);
                        if (peer) {
                            this.remotePeers.delete(pkt.senderId);
                            this.onChat('LIVE-MP', `${peer.callsign} left room ${this.room}.`);
                            this.emitRoster();
                        }
                    }
                };
            } catch (_) {
                this.channel = null;
            }
        }
    }

    initSimulatedPeer() {
        if (!this.remotePeers.has('BOT-VEX')) {
            this.remotePeers.set('BOT-VEX', {
                id: 'BOT-VEX',
                callsign: 'SquadBot-Vex',
                charId: 'striker',
                accent: 0xf43f5e,
                pos: { x: 3.6, y: 1.0, z: -2.5 },
                rotY: Math.PI,
                anim: 'Running',
                simulated: true,
                lastSeen: performance.now()
            });
        }
        this.emitRoster();
    }

    getLivePlayerCount() {
        let count = this.joinedServer ? 1 : 0;
        this.remotePeers.forEach((p) => {
            if (!p.simulated) count++;
        });
        return count;
    }

    emitRoster() {
        if (this.onRosterUpdate) {
            const names = [];
            if (this.joinedServer) names.push(`${this.callsign} (You)`);
            this.remotePeers.forEach((p) => {
                names.push(p.simulated ? `${p.callsign} [Bot]` : `${p.callsign} [Live]`);
            });
            this.onRosterUpdate(names, this.joinedServer, this.transportLabel);
        }
    }

    joinServer(url, room, callsign, inviteCode = '', modeOverride = null) {
        if (modeOverride === 'PUBLIC' || modeOverride === 'PRIVATE') {
            gameProgression.serverMode = modeOverride;
            saveProgressionState();
        }

        const cleanRoom = (room || 'RBRMR-01').trim().toUpperCase();
        if (!cleanRoom) {
            this.onChat('NET', 'Enter a room code or pick a server from the browser.');
            showToast('ROOM CODE NEEDED', 'Enter any room code (e.g. RBRMR-01) to join.');
            return false;
        }

        if (gameProgression.serverMode === 'PRIVATE') {
            const code = (inviteCode || '').trim().toUpperCase();
            if (!code) {
                this.onChat('AUTH', 'Private server requires a Room Code + One-Time Creator Invite.');
                showToast('PRIVATE INVITE REQUIRED', 'Enter a 1-time invite token or switch to PUBLIC.');
                return false;
            }
            if (gameProgression.consumedInvites.includes(code)) {
                this.onChat('AUTH', `Invite "${code}" was already used once and is expired.`);
                showToast('INVITE ALREADY USED', 'Issue a fresh one-time invite token.');
                return false;
            }
            const matchesCreatorInvite = gameProgression.creatorOneTimeInvite && code === gameProgression.creatorOneTimeInvite;
            const matchesSquadInvite = code.startsWith('INV-') && code.length >= 6;
            if (!matchesCreatorInvite && !matchesSquadInvite) {
                this.onChat('AUTH', 'Invalid one-time creator invite token.');
                showToast('INVALID INVITE', 'Issue a 1-use invite or use PUBLIC mode.');
                return false;
            }
            gameProgression.consumedInvites.push(code);
            if (code === gameProgression.creatorOneTimeInvite) {
                gameProgression.creatorOneTimeInvite = '';
            }
            saveProgressionState();
            syncAllProgressionUI();
            this.onChat('AUTH', `Verified private room ${cleanRoom} with 1-use token ${code}.`);
        }

        this.disconnect(true);
        this.url = (url || '').trim();
        this.room = cleanRoom;
        const fallbackName = (gameProgression.account.displayName && gameProgression.account.displayName !== 'Guest Operative')
            ? gameProgression.account.displayName
            : (gameProgression.account.username && gameProgression.account.username !== 'guest_01'
                ? gameProgression.account.username
                : 'Operative-01');
        this.callsign = (callsign || fallbackName).trim() || 'Operative-01';
        this.joinedServer = true;
        this.transportLabel = this.channel ? 'MULTI-TAB LIVE + SIM' : 'SIM PEERS';

        if (this.channel) {
            this.channel.postMessage({
                type: 'hello',
                senderId: this.clientId,
                room: this.room,
                callsign: this.callsign,
                charId: currentChar.id,
                accent: currentSkin.accent,
                pos: { x: player.position.x, y: player.position.y, z: player.position.z },
                rotY: player.rotationY,
                anim: player.activeName
            });
        }

        this.onChat('NET', `Joined ${gameProgression.serverMode} server [${this.room}] as ${this.callsign} (no email needed).`);

        if (this.url) {
            try {
                this.ws = new WebSocket(this.url);
                this.ws.onopen = () => {
                    this.transportLabel = 'WEBSOCKET + MULTI-TAB LIVE';
                    this.onChat('NET', `WebSocket relay connected for room ${this.room}!`);
                    this.send({ type: 'join', room: this.room, callsign: this.callsign, mode: gameProgression.serverMode });
                    this.emitRoster();
                };
                this.ws.onmessage = (evt) => {
                    try {
                        const pkt = JSON.parse(evt.data);
                        if (pkt.room && pkt.room !== this.room) return;
                        if (pkt.senderId === this.clientId || pkt.callsign === this.callsign) return;
                        if (pkt.type === 'chat' && pkt.text) {
                            this.onChat(pkt.callsign || 'PEER', pkt.text);
                        } else if (pkt.type === 'state' && pkt.pos) {
                            this.remotePeers.set(pkt.senderId || pkt.callsign || 'REMOTE', {
                                id: pkt.senderId || pkt.callsign || 'REMOTE',
                                callsign: pkt.callsign || 'REMOTE',
                                charId: pkt.charId || 'valkyrie',
                                accent: pkt.accent || 0x38bdf8,
                                pos: pkt.pos,
                                rotY: pkt.rotY || 0,
                                anim: pkt.anim || 'Idle',
                                simulated: false,
                                lastSeen: performance.now()
                            });
                            this.emitRoster();
                            if (this.onRemoteState) this.onRemoteState();
                        }
                    } catch (_) {}
                };
                this.ws.onerror = () => {
                    this.transportLabel = this.channel ? 'MULTI-TAB LIVE + SIM' : 'SIM PEERS';
                    this.emitRoster();
                };
                this.ws.onclose = () => {
                    this.transportLabel = this.channel ? 'MULTI-TAB LIVE + SIM' : 'SIM PEERS';
                    this.emitRoster();
                };
            } catch (_) {}
        }

        this.emitRoster();
        showToast('JOINED SERVER: ' + this.room, `Playing as ${this.callsign} • Real multiplayer active`);
        return true;
    }

    disconnect(silent = false) {
        if (this.channel && this.joinedServer) {
            try {
                this.channel.postMessage({
                    type: 'bye',
                    senderId: this.clientId,
                    room: this.room,
                    callsign: this.callsign
                });
            } catch (_) {}
        }
        if (this.ws) {
            try { this.ws.close(); } catch (_) {}
            this.ws = null;
        }
        this.joinedServer = false;
        this.transportLabel = 'STANDBY + SIM';
        Array.from(this.remotePeers.keys()).forEach((k) => {
            if (k !== 'BOT-VEX') this.remotePeers.delete(k);
        });
        if (!silent) {
            this.onChat('NET', `Left room ${this.room}. SquadBot-Vex still active.`);
        }
        this.emitRoster();
    }

    send(payload) {
        const enriched = { ...payload, senderId: this.clientId, room: this.room, callsign: this.callsign };
        if (this.channel && this.joinedServer) {
            try { this.channel.postMessage(enriched); } catch (_) {}
        }
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            try { this.ws.send(JSON.stringify(enriched)); } catch (_) {}
        }
    }

    broadcastPlayerState(statePayload) {
        if (!this.joinedServer) return;
        const now = performance.now();
        if (now - this.lastBroadcastSent < 65) return;
        this.lastBroadcastSent = now;
        this.send({ type: 'state', ...statePayload });
    }

    sendChat(text) {
        const msg = (text || '').trim();
        if (!msg) return;
        if (!this.joinedServer) {
            this.joinServer(
                document.getElementById('mp-ws-url')?.value || this.url,
                document.getElementById('mp-room-input')?.value || this.room,
                document.getElementById('mp-name-input')?.value || this.callsign
            );
        }
        this.onChat(this.callsign, msg);
        this.send({ type: 'chat', text: msg });
    }

    updateSimulatedPeers(dt, elapsed) {
        const bot = this.remotePeers.get('BOT-VEX');
        if (!bot) return;
        this.botPhase += dt * 1.15;
        bot.pos.x = player.position.x + Math.cos(this.botPhase) * 4.2;
        bot.pos.z = player.position.z + Math.sin(this.botPhase * 0.85) * 4.2;
        bot.pos.y = player.position.y + Math.abs(Math.sin(elapsed * 4.2)) * 0.35;
        bot.rotY = Math.atan2(-Math.sin(this.botPhase), Math.cos(this.botPhase) * 0.85);
        bot.anim = 'Running';

        const now = performance.now();
        let removedAny = false;
        this.remotePeers.forEach((p, key) => {
            if (!p.simulated && p.lastSeen && now - p.lastSeen > 6000) {
                this.remotePeers.delete(key);
                removedAny = true;
            }
        });
        if (removedAny) this.emitRoster();
    }
}

// ==========================================
// 1. PROCEDURAL WEBAUDIO SYNTHESIZER
// ==========================================
class SoundSynth {
    constructor() {
        this.enabled = true;
        this.ctx = null;
    }
    ensureCtx() {
        if (!this.enabled) return null;
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) this.ctx = new AudioCtx();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
        return this.ctx;
    }
    tone(freq, endFreq, dur, type = 'sine', vol = 0.12) {
        const ctx = this.ensureCtx();
        if (!ctx) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), ctx.currentTime + dur);
        gain.gain.setValueAtTime(vol, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + dur);
    }
    playJump(doubleJump = false) {
        this.tone(doubleJump ? 340 : 220, doubleJump ? 680 : 460, 0.16, 'triangle', 0.13);
    }
    playDash() {
        this.tone(520, 140, 0.2, 'sawtooth', 0.11);
    }
    playPunch() {
        this.tone(180, 55, 0.14, 'square', 0.14);
    }
    playCorePickup() {
        this.tone(587.33, 880, 0.18, 'sine', 0.14);
        setTimeout(() => this.tone(880, 1174.66, 0.22, 'triangle', 0.12), 70);
    }
    playPuzzleChime(step = 0) {
        const base = 440 + step * 110;
        this.tone(base, base * 1.25, 0.22, 'triangle', 0.13);
    }
    playJumpPad() {
        this.tone(240, 920, 0.28, 'sine', 0.16);
    }
    playDamage() {
        this.tone(160, 48, 0.3, 'sawtooth', 0.16);
    }
}
const sfx = new SoundSynth();

// ==========================================
// 2. PROCEDURAL PBR HEX-CIRCUIT & GLOW SPRITE
// ==========================================
function createHexMetalTextures() {
    const size = 512;
    const diffCanvas = document.createElement('canvas');
    diffCanvas.width = size;
    diffCanvas.height = size;
    const ctx = diffCanvas.getContext('2d');

    ctx.fillStyle = '#152036';
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 1800; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(148, 163, 184, 0.04)' : 'rgba(2, 6, 23, 0.28)';
        ctx.fillRect(Math.random() * size, Math.random() * size, 16, 1);
    }

    ctx.strokeStyle = '#25385c';
    ctx.lineWidth = 2;
    const r = 32;
    const dx = r * 1.5;
    const dy = r * Math.sqrt(3);
    for (let x = -r; x < size + r * 2; x += dx) {
        for (let y = -r; y < size + r * 2; y += dy) {
            const offsetY = (Math.round(x / dx) % 2 === 0) ? 0 : dy / 2;
            ctx.beginPath();
            for (let side = 0; side < 6; side++) {
                const ang = (Math.PI / 3) * side;
                const px = x + r * Math.cos(ang);
                const py = y + offsetY + r * Math.sin(ang);
                if (side === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.stroke();
        }
    }

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.38)';
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, size - 8, size - 8);

    const diffuseMap = new THREE.CanvasTexture(diffCanvas);
    diffuseMap.wrapS = THREE.RepeatWrapping;
    diffuseMap.wrapT = THREE.RepeatWrapping;
    return { diffuseMap };
}

function createGlowSpriteTexture() {
    const size = 128;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.45)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(c);
}

const pbrTextures = createHexMetalTextures();
const glowSpriteTex = createGlowSpriteTexture();

function attachGlowHalo(parent, colorHex, scale = 2.6, yOffset = 0) {
    const mat = new THREE.SpriteMaterial({
        map: glowSpriteTex,
        color: colorHex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.78
    });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(scale, scale, 1);
    sprite.position.y = yOffset;
    parent.add(sprite);
    return sprite;
}

// ==========================================
// 3. THREE.JS RENDERER, SCENE & LIGHTING
// ==========================================
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070d1c);
scene.fog = new THREE.FogExp2(0x070d1c, 0.0048);

const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.1, 520);

const hemiLight = new THREE.HemisphereLight(0x7dd3fc, 0x0f172a, 0.85);
hemiLight.position.set(0, 80, 0);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xf1f5f9, 1.15);
dirLight.position.set(35, 65, 35);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 1024;
dirLight.shadow.mapSize.height = 1024;
dirLight.shadow.camera.near = 5;
dirLight.shadow.camera.far = 175;
const shadowRange = 60;
dirLight.shadow.camera.left = -shadowRange;
dirLight.shadow.camera.right = shadowRange;
dirLight.shadow.camera.top = shadowRange;
dirLight.shadow.camera.bottom = -shadowRange;
dirLight.shadow.bias = -0.0005;
scene.add(dirLight);
scene.add(dirLight.target);

const accentLight = new THREE.PointLight(0x38bdf8, 1.35, 34);
scene.add(accentLight);

const dustCount = 360;
const dustGeo = new THREE.BufferGeometry();
const dustPos = new Float32Array(dustCount * 3);
for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 150;
    dustPos[i * 3 + 1] = Math.random() * 65 - 5;
    dustPos[i * 3 + 2] = -Math.random() * 920 + 30;
}
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const dustMotes = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: 0x38bdf8, size: 0.35, transparent: true, opacity: 0.55 })
);
scene.add(dustMotes);

// ==========================================
// 4. OPERATIVES, SKINS & LIVE PEDESTAL
// ==========================================
const CHARACTER_ROSTER = [
    {
        id: 'valkyrie',
        code: 'UNIT-01 // VALKYRIE',
        role: 'Skeletal Mech • Balanced Mobility & Double Jump',
        speedMult: 1.0,
        jumpMult: 1.0,
        dashCd: 0.8,
        punchReach: 3.5,
        glideGravity: 34.0,
        maxJumps: 2
    },
    {
        id: 'striker',
        code: 'XENO-7 // STRIKER',
        role: 'Cyber Ninja • +20% Sprint Speed & Rapid Dash',
        speedMult: 1.2,
        jumpMult: 1.04,
        dashCd: 0.45,
        punchReach: 3.7,
        glideGravity: 34.0,
        maxJumps: 2
    },
    {
        id: 'colossus',
        code: 'TITAN-X // COLOSSUS',
        role: 'Heavy Juggernaut • Wide Kinetic Shockwave Punch',
        speedMult: 0.94,
        jumpMult: 1.0,
        dashCd: 0.92,
        punchReach: 4.9,
        glideGravity: 34.0,
        maxJumps: 2
    },
    {
        id: 'spectre',
        code: 'AERO-V // SPECTRE',
        role: 'Winged Drone • Low-Gravity Thruster Glide (Hold Jump)',
        speedMult: 1.06,
        jumpMult: 1.08,
        dashCd: 0.65,
        punchReach: 3.5,
        glideGravity: 13.5,
        maxJumps: 2
    },
    {
        id: 'drift',
        code: 'NOVA-9 // DRIFT',
        role: 'Neon Hover-Skater • Fast Dash & Triple Air-Hop',
        speedMult: 1.25,
        jumpMult: 1.06,
        dashCd: 0.38,
        punchReach: 3.8,
        glideGravity: 28.0,
        maxJumps: 3
    },
    {
        id: 'warden',
        code: 'KRAKEN-0 // WARDEN',
        role: 'Shock-Slam Guardian • Extra Punch Reach & Slam Burst',
        speedMult: 0.98,
        jumpMult: 1.05,
        dashCd: 0.72,
        punchReach: 5.5,
        glideGravity: 34.0,
        maxJumps: 2
    },
    {
        id: 'jackolantern',
        code: 'HALLOW-0 // JACK-O-MECH',
        role: 'Halloween Operative • Pumpkin Core & Fiery Blast Affinity',
        speedMult: 1.12,
        jumpMult: 1.1,
        dashCd: 0.52,
        punchReach: 4.4,
        glideGravity: 24.0,
        maxJumps: 2,
        eventTag: 'HALLOWEEN'
    },
    {
        id: 'reaperbot',
        code: 'PHANTOM-X // GRAVE-DRONE',
        role: 'Halloween Operative • Night-Haunt Glide & Long Reach',
        speedMult: 1.15,
        jumpMult: 1.12,
        dashCd: 0.48,
        punchReach: 4.6,
        glideGravity: 15.0,
        maxJumps: 2,
        eventTag: 'HALLOWEEN'
    }
];

const EXOSUIT_SKINS = [
    { id: 'cyan', name: 'CYAN', primary: 0x334155, accent: 0x0ea5e9, emissive: 0x0284c7, hex: '#38bdf8', sbCost: 0 },
    { id: 'crimson', name: 'CRIMSON', primary: 0x1e293b, accent: 0xf43f5e, emissive: 0xe11d48, hex: '#fb7185', sbCost: 0 },
    { id: 'solar', name: 'SOLAR', primary: 0x3f3f46, accent: 0xf59e0b, emissive: 0xd97706, hex: '#fbbf24', sbCost: 0 },
    { id: 'emerald', name: 'EMERALD', primary: 0x1e293b, accent: 0x10b981, emissive: 0x059669, hex: '#34d399', sbCost: 0 },
    { id: 'violet', name: 'VIOLET', primary: 0x2e1065, accent: 0xa855f7, emissive: 0x7e22ce, hex: '#c084fc', sbCost: 0 },
    { id: 'stealth', name: 'STEALTH', primary: 0x0f172a, accent: 0x94a3b8, emissive: 0x475569, hex: '#cbd5e1', sbCost: 0 },
    { id: 'frostbite', name: 'FROSTBITE', primary: 0x0c4a6e, accent: 0xe0f2fe, emissive: 0x7dd3fc, hex: '#bae6fd', sbCost: 24, shopSkin: true },
    { id: 'candycane', name: 'CANDY CANE', primary: 0x991b1b, accent: 0xf8fafc, emissive: 0xef4444, hex: '#fca5a5', sbCost: 36, shopSkin: true },
    { id: 'pumpkin', name: 'PUMPKIN', primary: 0x431407, accent: 0xf97316, emissive: 0xea580c, hex: '#fb923c', sbCost: 20, shopSkin: true, eventTag: 'HALLOWEEN' },
    { id: 'haunted', name: 'HAUNTED', primary: 0x1e1b4b, accent: 0xf97316, emissive: 0x9333ea, hex: '#c084fc', sbCost: 30, shopSkin: true, eventTag: 'HALLOWEEN' }
];

let currentChar = CHARACTER_ROSTER[0];
let currentSkin = EXOSUIT_SKINS[0];
let trailEnabled = true;

const menuPedestal = new THREE.Group();
menuPedestal.position.set(0, 0.6, 0);
scene.add(menuPedestal);

const pedBase = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 2.7, 0.35, 32),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.75, roughness: 0.4 })
);
pedBase.position.y = 0.17;
pedBase.receiveShadow = true;
menuPedestal.add(pedBase);

const pedRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.15, 0.06, 12, 48),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
);
pedRing.rotation.x = Math.PI / 2;
pedRing.position.y = 0.36;
menuPedestal.add(pedRing);

const pedBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(1.85, 2.05, 3.6, 32, 1, true),
    new THREE.MeshBasicMaterial({
        color: 0x0ea5e9,
        transparent: true,
        opacity: 0.09,
        side: THREE.DoubleSide,
        depthWrite: false
    })
);
pedBeam.position.y = 2.1;
menuPedestal.add(pedBeam);

// ==========================================
// 5. MULTI-CHARACTER 3D RIG & ANIMATIONS
// ==========================================
const player = {
    group: new THREE.Group(),
    model: null,
    mixer: null,
    actions: {},
    activeAction: null,
    activeName: 'Idle',
    position: new THREE.Vector3(0, 1.0, 0),
    velocity: new THREE.Vector3(0, 0, 0),
    rotationY: 0,
    grounded: false,
    jumpHeld: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    jumpsRemaining: 2,
    dashTimer: 0,
    dashCooldown: 0,
    punchTimer: 0,
    emoteTimer: 0,
    invulnTimer: 0,
    radius: 0.55,
    rigParts: null
};
scene.add(player.group);

function updateArmoryBadge() {
    const shortCode = currentChar.code.split('//')[0].trim();
    const badge = document.getElementById('armory-current-badge');
    if (badge) badge.textContent = `${shortCode} // ${currentSkin.name}`;
}

function applyExosuitSkin(skin) {
    currentSkin = skin;
    updateArmoryBadge();
    pedRing.material.color.setHex(skin.accent);
    pedBeam.material.color.setHex(skin.accent);
    accentLight.color.setHex(skin.accent);

    if (!player.model) return;
    player.model.traverse((child) => {
        if (child.isMesh && child.material) {
            const matName = (child.material.name || '').toLowerCase();
            if (child.userData.partType === 'primary' || matName.includes('main') || matName.includes('body') || matName.includes('vanguard')) {
                child.material.color.setHex(skin.primary);
            } else if (child.userData.partType === 'accent' || matName.includes('grey') || matName.includes('dark') || matName.includes('joint')) {
                child.material.color.setHex(skin.accent);
                if (child.material.emissive) {
                    child.material.emissive.setHex(skin.emissive);
                    child.material.emissiveIntensity = 0.45;
                }
            } else if (child.userData.partType === 'visor') {
                child.material.color.setHex(skin.accent);
            }
        }
    });
}

function fadeToAction(name, duration = 0.18) {
    if (player.activeName === name && player.activeAction) return;
    player.activeName = name;

    const animHud = document.getElementById('hud-anim');
    if (animHud) animHud.textContent = name;

    if (!player.mixer) return;

    let clipKey = name;
    if (!player.actions[clipKey]) {
        if (clipKey === 'Running' && player.actions['Run']) clipKey = 'Run';
        else if (clipKey === 'Walking' && player.actions['Walk']) clipKey = 'Walk';
        else if (clipKey === 'Idle') clipKey = 'Idle';
    }

    const next = player.actions[clipKey];
    if (!next) return;
    const prev = player.activeAction;
    if (prev && prev !== next) {
        prev.fadeOut(duration);
    }
    next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).fadeIn(duration).play();
    player.activeAction = next;
}

function clearCurrentCharacterModel() {
    if (player.model) {
        player.group.remove(player.model);
        player.model = null;
    }
    player.mixer = null;
    player.actions = {};
    player.activeAction = null;
    player.rigParts = null;
}

function buildValkyrieFallback() {
    const root = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: currentSkin.primary, metalness: 0.55, roughness: 0.42 });
    const jointMat = new THREE.MeshStandardMaterial({ color: currentSkin.accent, emissive: currentSkin.emissive, emissiveIntensity: 0.45 });
    const visorMat = new THREE.MeshBasicMaterial({ color: currentSkin.accent });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.05, 0.55), bodyMat);
    torso.position.y = 1.28;
    torso.userData.partType = 'primary';
    torso.castShadow = true;
    root.add(torso);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.54, 0.6), bodyMat);
    head.position.y = 2.12;
    head.userData.partType = 'primary';
    head.castShadow = true;
    root.add(head);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.08), visorMat);
    visor.position.set(0, 2.14, 0.3);
    visor.userData.partType = 'visor';
    root.add(visor);

    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.84, 0.25), jointMat);
    leftArm.position.set(-0.64, 1.26, 0);
    leftArm.userData.partType = 'accent';
    root.add(leftArm);

    const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.84, 0.25), jointMat);
    rightArm.position.set(0.64, 1.26, 0);
    rightArm.userData.partType = 'accent';
    root.add(rightArm);

    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.82, 0.28), jointMat);
    leftLeg.position.set(-0.25, 0.41, 0);
    leftLeg.userData.partType = 'accent';
    root.add(leftLeg);

    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.82, 0.28), jointMat);
    rightLeg.position.set(0.25, 0.41, 0);
    rightLeg.userData.partType = 'accent';
    root.add(rightLeg);

    player.rigParts = { type: 'biped', torso, head, leftArm, rightArm, leftLeg, rightLeg };
    player.model = root;
    player.group.add(root);
}

function buildStrikerFallback() {
    const root = new THREE.Group();
    const armorMat = new THREE.MeshStandardMaterial({ color: currentSkin.primary, metalness: 0.65, roughness: 0.35 });
    const neonMat = new THREE.MeshStandardMaterial({ color: currentSkin.accent, emissive: currentSkin.emissive, emissiveIntensity: 0.48 });
    const bladeMat = new THREE.MeshBasicMaterial({ color: currentSkin.accent });

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.28, 1.05, 8), armorMat);
    torso.position.y = 1.32;
    torso.userData.partType = 'primary';
    torso.castShadow = true;
    root.add(torso);

    const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.95), neonMat);
    scarf.position.set(0, 1.78, -0.45);
    scarf.rotation.x = -0.35;
    scarf.userData.partType = 'accent';
    root.add(scarf);

    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.45, 0.14), bladeMat);
    blade.position.set(0.15, 1.55, -0.32);
    blade.rotation.z = -0.42;
    blade.userData.partType = 'visor';
    root.add(blade);

    const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 1), armorMat);
    head.position.y = 2.08;
    head.userData.partType = 'primary';
    root.add(head);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.15), bladeMat);
    visor.position.set(0, 2.08, 0.26);
    visor.userData.partType = 'visor';
    root.add(visor);

    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.85, 0.2), neonMat);
    leftArm.position.set(-0.52, 1.3, 0);
    leftArm.userData.partType = 'accent';
    root.add(leftArm);

    const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.85, 0.2), neonMat);
    rightArm.position.set(0.52, 1.3, 0);
    rightArm.userData.partType = 'accent';
    root.add(rightArm);

    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.88, 0.22), armorMat);
    leftLeg.position.set(-0.22, 0.44, 0);
    leftLeg.userData.partType = 'primary';
    root.add(leftLeg);

    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.88, 0.22), armorMat);
    rightLeg.position.set(0.22, 0.44, 0);
    rightLeg.userData.partType = 'primary';
    root.add(rightLeg);

    player.rigParts = { type: 'ninja', torso, head, scarf, leftArm, rightArm, leftLeg, rightLeg };
    player.model = root;
    player.group.add(root);
}

function buildColossusRig() {
    const root = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: currentSkin.primary, metalness: 0.65, roughness: 0.42 });
    const coreMat = new THREE.MeshStandardMaterial({ color: currentSkin.accent, emissive: currentSkin.emissive, emissiveIntensity: 0.48 });
    const visorMat = new THREE.MeshBasicMaterial({ color: currentSkin.accent });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.25, 0.88), hullMat);
    torso.position.y = 1.48;
    torso.userData.partType = 'primary';
    torso.castShadow = true;
    root.add(torso);

    const chestReactor = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 16), visorMat);
    chestReactor.rotation.x = Math.PI / 2;
    chestReactor.position.set(0, 1.52, 0.45);
    chestReactor.userData.partType = 'visor';
    root.add(chestReactor);

    [-0.92, 0.92].forEach((sx) => {
        const pod = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.56, 0.78), coreMat);
        pod.position.set(sx, 2.02, 0);
        pod.userData.partType = 'accent';
        pod.castShadow = true;
        root.add(pod);
    });

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.42, 0.56), hullMat);
    head.position.y = 2.28;
    head.userData.partType = 'primary';
    root.add(head);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.08), visorMat);
    visor.position.set(0, 2.28, 0.29);
    visor.userData.partType = 'visor';
    root.add(visor);

    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.05, 0.38), coreMat);
    leftArm.position.set(-0.94, 1.28, 0);
    leftArm.userData.partType = 'accent';
    leftArm.castShadow = true;
    root.add(leftArm);

    const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.05, 0.38), coreMat);
    rightArm.position.set(0.94, 1.28, 0);
    rightArm.userData.partType = 'accent';
    rightArm.castShadow = true;
    root.add(rightArm);

    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.92, 0.46), hullMat);
    leftLeg.position.set(-0.38, 0.46, 0);
    leftLeg.userData.partType = 'primary';
    leftLeg.castShadow = true;
    root.add(leftLeg);

    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.92, 0.46), hullMat);
    rightLeg.position.set(0.38, 0.46, 0);
    rightLeg.userData.partType = 'primary';
    rightLeg.castShadow = true;
    root.add(rightLeg);

    player.rigParts = { type: 'colossus', torso, head, leftArm, rightArm, leftLeg, rightLeg };
    player.model = root;
    player.group.add(root);
}

function buildSpectreRig() {
    const root = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: currentSkin.primary, metalness: 0.6, roughness: 0.35 });
    const wingMat = new THREE.MeshStandardMaterial({ color: currentSkin.accent, emissive: currentSkin.emissive, emissiveIntensity: 0.48 });
    const haloMat = new THREE.MeshBasicMaterial({ color: currentSkin.accent });

    const torso = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.25, 12), hullMat);
    torso.rotation.x = Math.PI;
    torso.position.y = 1.42;
    torso.userData.partType = 'primary';
    torso.castShadow = true;
    root.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 16), hullMat);
    head.position.y = 2.22;
    head.userData.partType = 'primary';
    root.add(head);

    const visor = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.05, 8, 20), haloMat);
    visor.position.set(0, 2.22, 0.22);
    visor.userData.partType = 'visor';
    root.add(visor);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.045, 8, 32), haloMat);
    halo.position.set(0, 2.38, -0.25);
    halo.userData.partType = 'visor';
    root.add(halo);

    const leftWingPivot = new THREE.Group();
    leftWingPivot.position.set(-0.35, 1.75, -0.22);
    const leftWing = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.24, 0.08), wingMat);
    leftWing.position.set(-0.62, 0.12, 0);
    leftWing.rotation.z = 0.25;
    leftWing.userData.partType = 'accent';
    leftWingPivot.add(leftWing);
    root.add(leftWingPivot);

    const rightWingPivot = new THREE.Group();
    rightWingPivot.position.set(0.35, 1.75, -0.22);
    const rightWing = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.24, 0.08), wingMat);
    rightWing.position.set(0.62, 0.12, 0);
    rightWing.rotation.z = -0.25;
    rightWing.userData.partType = 'accent';
    rightWingPivot.add(rightWing);
    root.add(rightWingPivot);

    const leftArm = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), wingMat);
    leftArm.position.set(-0.68, 1.35, 0.15);
    leftArm.userData.partType = 'accent';
    root.add(leftArm);

    const rightArm = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), wingMat);
    rightArm.position.set(0.68, 1.35, 0.15);
    rightArm.userData.partType = 'accent';
    root.add(rightArm);

    player.rigParts = { type: 'spectre', torso, head, halo, leftWingPivot, rightWingPivot, leftArm, rightArm };
    player.model = root;
    player.group.add(root);
}

function buildDriftRig() {
    const root = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: currentSkin.primary, metalness: 0.7, roughness: 0.28 });
    const neonMat = new THREE.MeshStandardMaterial({ color: currentSkin.accent, emissive: currentSkin.emissive, emissiveIntensity: 0.55 });
    const glowMat = new THREE.MeshBasicMaterial({ color: currentSkin.accent });

    const board = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 1.65), neonMat);
    board.position.set(0, 0.22, 0.05);
    board.userData.partType = 'accent';
    board.castShadow = true;
    root.add(board);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.96, 0.44), hullMat);
    torso.position.y = 1.28;
    torso.userData.partType = 'primary';
    torso.castShadow = true;
    root.add(torso);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.48, 0.56), hullMat);
    head.position.y = 2.04;
    head.userData.partType = 'primary';
    root.add(head);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.1), glowMat);
    visor.position.set(0, 2.06, 0.28);
    visor.userData.partType = 'visor';
    root.add(visor);

    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.78, 0.22), neonMat);
    leftArm.position.set(-0.56, 1.28, 0.1);
    leftArm.rotation.z = 0.25;
    leftArm.userData.partType = 'accent';
    root.add(leftArm);

    const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.78, 0.22), neonMat);
    rightArm.position.set(0.56, 1.28, 0.1);
    rightArm.rotation.z = -0.25;
    rightArm.userData.partType = 'accent';
    root.add(rightArm);

    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.24), hullMat);
    leftLeg.position.set(-0.22, 0.55, 0.16);
    leftLeg.userData.partType = 'primary';
    root.add(leftLeg);

    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.24), hullMat);
    rightLeg.position.set(0.22, 0.55, -0.14);
    rightLeg.userData.partType = 'primary';
    root.add(rightLeg);

    player.rigParts = { type: 'drift', board, torso, head, leftArm, rightArm, leftLeg, rightLeg };
    player.model = root;
    player.group.add(root);
}

function buildWardenRig() {
    const root = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: currentSkin.primary, metalness: 0.72, roughness: 0.36 });
    const coreMat = new THREE.MeshStandardMaterial({ color: currentSkin.accent, emissive: currentSkin.emissive, emissiveIntensity: 0.52 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: currentSkin.accent });

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.54, 1.22, 10), hullMat);
    torso.position.y = 1.42;
    torso.userData.partType = 'primary';
    torso.castShadow = true;
    root.add(torso);

    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.07, 8, 24), eyeMat);
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 2.28;
    crown.userData.partType = 'visor';
    root.add(crown);

    const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 1), coreMat);
    head.position.y = 2.1;
    head.userData.partType = 'accent';
    root.add(head);

    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.08, 0.36), coreMat);
    leftArm.position.set(-0.86, 1.28, 0);
    leftArm.userData.partType = 'accent';
    leftArm.castShadow = true;
    root.add(leftArm);

    const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.08, 0.36), coreMat);
    rightArm.position.set(0.86, 1.28, 0);
    rightArm.userData.partType = 'accent';
    rightArm.castShadow = true;
    root.add(rightArm);

    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.85, 0.38), hullMat);
    leftLeg.position.set(-0.34, 0.42, 0);
    leftLeg.userData.partType = 'primary';
    root.add(leftLeg);

    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.85, 0.38), hullMat);
    rightLeg.position.set(0.34, 0.42, 0);
    rightLeg.userData.partType = 'primary';
    root.add(rightLeg);

    player.rigParts = { type: 'warden', torso, head, crown, leftArm, rightArm, leftLeg, rightLeg };
    player.model = root;
    player.group.add(root);
}

function buildHalloweenOperativeRig(isPumpkin) {
    const root = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: currentSkin.primary, metalness: 0.6, roughness: 0.36 });
    const accentMat = new THREE.MeshStandardMaterial({ color: currentSkin.accent, emissive: currentSkin.emissive, emissiveIntensity: 0.55 });
    const glowMat = new THREE.MeshBasicMaterial({ color: isPumpkin ? 0xfb923c : 0xc084fc });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, 0.6), hullMat);
    torso.position.y = 1.3;
    torso.userData.partType = 'primary';
    torso.castShadow = true;
    root.add(torso);

    const head = isPumpkin
        ? new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 14), accentMat)
        : new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.85, 10), hullMat);
    head.scale.set(1.15, 0.9, 1.05);
    head.position.y = 2.15;
    head.userData.partType = isPumpkin ? 'accent' : 'primary';
    root.add(head);

    const eyeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.12), glowMat);
    eyeGlow.position.set(0, 2.14, 0.36);
    eyeGlow.userData.partType = 'visor';
    root.add(eyeGlow);

    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.86, 0.26), accentMat);
    leftArm.position.set(-0.66, 1.28, 0);
    leftArm.userData.partType = 'accent';
    root.add(leftArm);

    const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.86, 0.26), accentMat);
    rightArm.position.set(0.66, 1.28, 0);
    rightArm.userData.partType = 'accent';
    root.add(rightArm);

    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.84, 0.28), hullMat);
    leftLeg.position.set(-0.26, 0.42, 0);
    leftLeg.userData.partType = 'primary';
    root.add(leftLeg);

    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.84, 0.28), hullMat);
    rightLeg.position.set(0.26, 0.42, 0);
    rightLeg.userData.partType = 'primary';
    root.add(rightLeg);

    player.rigParts = { type: 'biped', torso, head, leftArm, rightArm, leftLeg, rightLeg };
    player.model = root;
    player.group.add(root);
}

function selectCharacter(charObj) {
    currentChar = charObj;
    player.jumpsRemaining = currentChar.maxJumps || 2;
    updateArmoryBadge();
    clearCurrentCharacterModel();

    const statusEl = document.getElementById('rig-status-text');
    const loader = new THREE.GLTFLoader();

    if (charObj.id === 'valkyrie') {
        if (statusEl) statusEl.innerHTML = `<span class="w-2 h-2 rounded-full bg-sky-400 animate-ping"></span><span>Loading UNIT-01 GLB Rig...</span>`;
        modelLoaderUI.start('LOADING UNIT-01 RIG', 'RobotExpressive.glb • Skeletal Mech', 2600000);
        let fallbackTriggered = false;
        const rigTimeout = setTimeout(() => {
            if (currentChar.id !== charObj.id || player.model) return;
            fallbackTriggered = true;
            buildValkyrieFallback();
            applyExosuitSkin(currentSkin);
            modelLoaderUI.finish(`${charObj.code} Fallback Rig Active`);
            if (statusEl) {
                statusEl.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-400"></span><span class="text-emerald-300">${charObj.code} Fallback Rig Ready</span>`;
            }
        }, 4500);

        loader.load(
            'https://threejs.org/examples/models/gltf/RobotExpressive/RobotExpressive.glb',
            (gltf) => {
                if (fallbackTriggered || currentChar.id !== 'valkyrie') return;
                clearTimeout(rigTimeout);
                modelLoaderUI.finish('UNIT-01 GLB Rig ready');
                const model = gltf.scene;
                model.scale.set(0.56, 0.56, 0.56);
                model.traverse((c) => {
                    if (c.isMesh) {
                        c.castShadow = true;
                        c.receiveShadow = true;
                        c.material = c.material.clone();
                    }
                });
                player.model = model;
                player.group.add(model);
                applyExosuitSkin(currentSkin);

                player.mixer = new THREE.AnimationMixer(model);
                const oneShotClips = ['Jump', 'Yes', 'No', 'Wave', 'Punch', 'ThumbsUp', 'Death', 'Sitting', 'Standing'];
                gltf.animations.forEach((clip) => {
                    const action = player.mixer.clipAction(clip);
                    if (oneShotClips.includes(clip.name)) {
                        action.clampWhenFinished = true;
                        action.loop = THREE.LoopOnce;
                    }
                    player.actions[clip.name] = action;
                });
                fadeToAction('Idle', 0.1);
                if (statusEl) statusEl.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-400"></span><span class="text-emerald-300">UNIT-01 Skeletal Rig (${gltf.animations.length} Clips)</span>`;
            },
            (xhr) => {
                if (fallbackTriggered || currentChar.id !== 'valkyrie') return;
                const total = (xhr && xhr.total) ? xhr.total : 2600000;
                const loaded = (xhr && xhr.loaded) ? xhr.loaded : 0;
                modelLoaderUI.updateProgress(loaded, total, 'Streaming RobotExpressive.glb...');
            },
            () => {
                if (fallbackTriggered || currentChar.id !== 'valkyrie') return;
                clearTimeout(rigTimeout);
                modelLoaderUI.finish('UNIT-01 Articulated Rig active');
                buildValkyrieFallback();
                applyExosuitSkin(currentSkin);
                if (statusEl) statusEl.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-400"></span><span class="text-emerald-300">UNIT-01 Articulated Rig Active</span>`;
            }
        );
    } else if (charObj.id === 'striker') {
        if (statusEl) statusEl.innerHTML = `<span class="w-2 h-2 rounded-full bg-sky-400 animate-ping"></span><span>Loading XENO-7 Striker Rig...</span>`;
        modelLoaderUI.start('LOADING XENO-7 RIG', 'Soldier.glb • Cyber Ninja', 1800000);
        let fallbackTriggered = false;
        const rigTimeout = setTimeout(() => {
            if (currentChar.id !== charObj.id || player.model) return;
            fallbackTriggered = true;
            buildStrikerFallback();
            applyExosuitSkin(currentSkin);
            modelLoaderUI.finish(`${charObj.code} Fallback Rig Active`);
            if (statusEl) {
                statusEl.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-400"></span><span class="text-emerald-300">${charObj.code} Fallback Rig Ready</span>`;
            }
        }, 4500);

        loader.load(
            'https://threejs.org/examples/models/gltf/Soldier.glb',
            (gltf) => {
                if (fallbackTriggered || currentChar.id !== 'striker') return;
                clearTimeout(rigTimeout);
                modelLoaderUI.finish('XENO-7 GLB Rig ready');
                const model = gltf.scene;
                model.scale.set(1.18, 1.18, 1.18);
                model.traverse((c) => {
                    if (c.isMesh) {
                        c.castShadow = true;
                        c.receiveShadow = true;
                        c.material = c.material.clone();
                        c.userData.partType = 'primary';
                    }
                });
                const katana = new THREE.Mesh(
                    new THREE.BoxGeometry(0.06, 1.25, 0.1),
                    new THREE.MeshBasicMaterial({ color: currentSkin.accent })
                );
                katana.position.set(0.12, 1.2, -0.22);
                katana.rotation.z = -0.45;
                katana.userData.partType = 'visor';
                model.add(katana);

                player.model = model;
                player.group.add(model);
                applyExosuitSkin(currentSkin);

                player.mixer = new THREE.AnimationMixer(model);
                gltf.animations.forEach((clip) => {
                    player.actions[clip.name] = player.mixer.clipAction(clip);
                });
                fadeToAction('Idle', 0.1);
                if (statusEl) statusEl.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-400"></span><span class="text-emerald-300">XENO-7 Skeletal GLB Rig Active</span>`;
            },
            (xhr) => {
                if (fallbackTriggered || currentChar.id !== 'striker') return;
                const total = (xhr && xhr.total) ? xhr.total : 1800000;
                const loaded = (xhr && xhr.loaded) ? xhr.loaded : 0;
                modelLoaderUI.updateProgress(loaded, total, 'Streaming Soldier.glb...');
            },
            () => {
                if (fallbackTriggered || currentChar.id !== 'striker') return;
                clearTimeout(rigTimeout);
                modelLoaderUI.finish('XENO-7 Ninja Rig active');
                buildStrikerFallback();
                applyExosuitSkin(currentSkin);
                if (statusEl) statusEl.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-400"></span><span class="text-emerald-300">XENO-7 Ninja Rig Active</span>`;
            }
        );
    } else if (charObj.id === 'colossus') {
        modelLoaderUI.start('BUILDING TITAN-X RIG', 'Heavy Juggernaut Mesh', 64000);
        modelLoaderUI.updateProgress(64000, 64000, 'Assembling TITAN-X armor...');
        buildColossusRig();
        applyExosuitSkin(currentSkin);
        modelLoaderUI.finish('TITAN-X Rig ready');
        if (statusEl) statusEl.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-400"></span><span class="text-emerald-300">TITAN-X Heavy Mech Rig Active</span>`;
    } else if (charObj.id === 'spectre') {
        modelLoaderUI.start('BUILDING AERO-V RIG', 'Winged Drone Mesh', 58000);
        modelLoaderUI.updateProgress(58000, 58000, 'Assembling AERO-V wings...');
        buildSpectreRig();
        applyExosuitSkin(currentSkin);
        modelLoaderUI.finish('AERO-V Rig ready');
        if (statusEl) statusEl.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-400"></span><span class="text-emerald-300">AERO-V Winged Drone Rig Active</span>`;
    } else if (charObj.id === 'drift') {
        modelLoaderUI.start('BUILDING NOVA-9 RIG', 'Neon Hover-Skater Mesh', 56000);
        modelLoaderUI.updateProgress(56000, 56000, 'Assembling NOVA-9 board...');
        buildDriftRig();
        applyExosuitSkin(currentSkin);
        modelLoaderUI.finish('NOVA-9 Rig ready');
        if (statusEl) statusEl.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-400"></span><span class="text-emerald-300">NOVA-9 Hover-Skater Rig Active</span>`;
    } else if (charObj.id === 'warden') {
        modelLoaderUI.start('BUILDING KRAKEN-0 RIG', 'Shock-Slam Guardian Mesh', 62000);
        modelLoaderUI.updateProgress(62000, 62000, 'Assembling KRAKEN-0 core...');
        buildWardenRig();
        applyExosuitSkin(currentSkin);
        modelLoaderUI.finish('KRAKEN-0 Rig ready');
        if (statusEl) statusEl.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-400"></span><span class="text-emerald-300">KRAKEN-0 Shock-Warden Rig Active</span>`;
    } else if (charObj.id === 'jackolantern' || charObj.id === 'reaperbot') {
        modelLoaderUI.start(`BUILDING ${charObj.code}`, 'Seasonal Operative Mesh', 54000);
        modelLoaderUI.updateProgress(54000, 54000, `Assembling ${charObj.code}...`);
        buildHalloweenOperativeRig(charObj.id === 'jackolantern');
        applyExosuitSkin(currentSkin);
        modelLoaderUI.finish(`${charObj.code} ready`);
        if (statusEl) statusEl.innerHTML = `<span class="w-2 h-2 rounded-full bg-orange-400"></span><span class="text-orange-300">${charObj.code} Active</span>`;
    }
}

// ==========================================
// 6. HANDCRAFTED 7-SECTOR WORLD & MODES
// ==========================================
const SECTORS = [
    {
        id: 0,
        tag: 'SECTOR 01',
        name: 'AWAKENING DOCKS',
        desc: 'Activate the Plasma Pylon switch, ride kinetic jump pads, and board the hover-ferry.',
        spawn: new THREE.Vector3(0, 1.0, 0),
        cpLabel: 'CP-01',
        objective: 'PUNCH THE GLOWING PYLON SWITCH TO LOWER THE PLASMA BARRIER'
    },
    {
        id: 1,
        tag: 'SECTOR 02',
        name: 'LASER GRID FOUNDRY',
        desc: 'Step on both Floor Pressure Nodes to unlock the blast gate and dodge foundry beams.',
        spawn: new THREE.Vector3(0, 3.0, -126),
        cpLabel: 'CP-02',
        objective: 'STEP ON BOTH FLOOR PRESSURE NODES TO OPEN THE BLAST GATE'
    },
    {
        id: 2,
        tag: 'SECTOR 03',
        name: 'KINETIC BRIDGEWORKS',
        desc: 'Align the 3 Crystal Monoliths to CYAN — MAGENTA — GOLD to materialize the skybridge.',
        spawn: new THREE.Vector3(0, 5.0, -256),
        cpLabel: 'CP-03',
        objective: 'PUNCH CRYSTALS TO MATCH [CYAN • MAGENTA • GOLD]'
    },
    {
        id: 3,
        tag: 'SECTOR 04',
        name: 'PRISM CORE VAULT',
        desc: 'Push or kinetically punch both Energy Cubes into the recessed floor sockets.',
        spawn: new THREE.Vector3(0, 11.0, -396),
        cpLabel: 'CP-04',
        objective: 'PUSH OR PUNCH BOTH ENERGY CUBES INTO FLOOR SOCKETS'
    },
    {
        id: 4,
        tag: 'SECTOR 05',
        name: 'ASCENSION SPIRE',
        desc: 'Scale the twin sky-launchers and activate both spire pylons to reach Sector 06.',
        spawn: new THREE.Vector3(0, 14.0, -536),
        cpLabel: 'CP-05',
        objective: 'ACTIVATE BOTH SPIRE PYLONS TO UNLOCK REACTOR OVERDRIVE'
    },
    {
        id: 5,
        tag: 'SECTOR 06',
        name: 'REACTOR OVERDRIVE',
        desc: 'Cross high-speed overdrive ferries, dodge rapid reactor beams, and light the core.',
        spawn: new THREE.Vector3(0, 20.6, -638),
        cpLabel: 'CP-06',
        objective: 'PUNCH THE REACTOR OVERDRIVE PYLON & CROSS TO CITADEL APEX'
    },
    {
        id: 6,
        tag: 'SECTOR 07',
        name: 'CITADEL APEX',
        desc: 'Final orbital sanctuary—ignite the Citadel Summit Pylons and enter the Portal.',
        spawn: new THREE.Vector3(0, 24.6, -752),
        cpLabel: 'CP-07',
        objective: 'ACTIVATE BOTH SUMMIT PYLONS TO IGNITE THE ASCENSION PORTAL'
    }
];

const worldObjects = [];
const platforms = [];
const movingPlatforms = [];
const barriers = [];
const interactSwitches = [];
const pressurePlates = [];
const crystalPuzzles = [];
const pushCubes = [];
const jumpPads = [];
const laserHazards = [];
const energyCores = [];
const checkpoints = [];
const particles = [];
const raceGates = [];
const chickens = [];
const brawlBots = [];
const gunProjectiles = [];
let gunModeState = { hp: 100, maxHp: 100, kills: 0, fireCooldown: 0, blocking: false, projectileType: 'bolt' };
const remotePeerMeshes = new Map();
let ascensionPortal = null;

const matPlatformBody = new THREE.MeshStandardMaterial({
    map: pbrTextures.diffuseMap,
    color: 0x94a3b8,
    roughness: 0.72,
    metalness: 0.35
});
const matTrimCyan = new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0ea5e9, emissiveIntensity: 0.55 });
const matTrimPurple = new THREE.MeshStandardMaterial({ color: 0x7e22ce, emissive: 0xa855f7, emissiveIntensity: 0.55 });
const matTrimGold = new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0xf59e0b, emissiveIntensity: 0.55 });

function trackWorldObj(obj) {
    scene.add(obj);
    worldObjects.push(obj);
    return obj;
}

function clearWorldObjects() {
    while (worldObjects.length > 0) {
        const obj = worldObjects.pop();
        scene.remove(obj);
    }
    platforms.length = 0;
    movingPlatforms.length = 0;
    barriers.length = 0;
    interactSwitches.length = 0;
    pressurePlates.length = 0;
    crystalPuzzles.length = 0;
    pushCubes.length = 0;
    jumpPads.length = 0;
    laserHazards.length = 0;
    energyCores.length = 0;
    checkpoints.length = 0;
    raceGates.length = 0;
    chickens.length = 0;
    brawlBots.length = 0;
    gunProjectiles.length = 0;
    gunModeState = { hp: 100, maxHp: 100, kills: 0, fireCooldown: 0, blocking: false, projectileType: 'bolt' };
    ascensionPortal = null;
}

function addPlatform(x, y, z, w, h, d, trimMat = matTrimCyan) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = trackWorldObj(new THREE.Mesh(geo, matPlatformBody));
    mesh.position.set(x, y - h / 2, z);
    mesh.receiveShadow = true;
    mesh.castShadow = true;

    const trim = trackWorldObj(new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.14, d + 0.08), trimMat));
    trim.position.set(x, y - 0.12, z);

    const plat = {
        mesh, trim, x, y, z, w, h, d,
        dx: 0, dy: 0, dz: 0,
        active: true
    };
    platforms.push(plat);
    return plat;
}

function addMovingPlatform(x1, y1, z1, x2, y2, z2, w, h, d, speed, trimMat = matTrimPurple) {
    const plat = addPlatform(x1, y1, z1, w, h, d, trimMat);
    movingPlatforms.push({
        plat,
        start: new THREE.Vector3(x1, y1, z1),
        end: new THREE.Vector3(x2, y2, z2),
        speed,
        phase: 0
    });
    return plat;
}

function addBarrierGate(x, y, z, w, h, d, colorHex = 0xf43f5e) {
    const group = trackWorldObj(new THREE.Group());
    group.position.set(x, y + h / 2, z);

    const field = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.34 })
    );
    group.add(field);

    for (let i = -h / 2 + 0.6; i < h / 2; i += 0.9) {
        const bar = new THREE.Mesh(
            new THREE.BoxGeometry(w, 0.08, d + 0.08),
            new THREE.MeshBasicMaterial({ color: colorHex })
        );
        bar.position.y = i;
        group.add(bar);
    }

    const gate = { group, x, y, z, w, h, d, open: false };
    barriers.push(gate);
    return gate;
}

function addEnergyPylonSwitch(x, y, z, onActivate) {
    const group = trackWorldObj(new THREE.Group());
    group.position.set(x, y, z);

    const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.85, 0.5, 16),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.4 })
    );
    base.position.y = 0.25;
    group.add(base);

    const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55, 0),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.8 })
    );
    crystal.position.y = 1.45;
    group.add(crystal);

    const halo = attachGlowHalo(crystal, 0xfbbf24, 2.8, 0);
    const sw = { group, crystal, halo, activated: false, onActivate };
    interactSwitches.push(sw);
    return sw;
}

function addJumpPad(x, y, z, boostY = 23.5) {
    const group = trackWorldObj(new THREE.Group());
    group.position.set(x, y + 0.08, z);

    const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(1.35, 1.55, 0.18, 24),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6, roughness: 0.4 })
    );
    group.add(disc);

    const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.15, 0.08, 10, 32),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.1;
    group.add(ring);

    attachGlowHalo(group, 0x38bdf8, 3.6, 0.35);
    jumpPads.push({ group, ring, x, y, z, boostY, radius: 1.55 });
}

function addLaserSweeper(x, y, z, length, axis = 'x', range = 5, speed = 2.0) {
    const group = trackWorldObj(new THREE.Group());
    group.position.set(x, y + 0.75, z);

    const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, length, 12),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e })
    );
    beam.rotation.z = Math.PI / 2;
    group.add(beam);

    attachGlowHalo(group, 0xf43f5e, 3.2, 0);
    laserHazards.push({
        group,
        origin: new THREE.Vector3(x, y + 0.75, z),
        length,
        axis,
        range,
        speed,
        phase: Math.random() * Math.PI * 2
    });
}

function addEnergyCore(x, y, z) {
    const group = trackWorldObj(new THREE.Group());
    group.position.set(x, y, z);

    const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.46, 0),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    group.add(core);

    const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.68, 0.04, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    group.add(ring);

    attachGlowHalo(group, 0xfbbf24, 2.7, 0);
    energyCores.push({ group, core, ring, baseY: y, collected: false });
}

function addCheckpoint(x, y, z, label, sectorIdx, nextObjective) {
    const group = trackWorldObj(new THREE.Group());
    group.position.set(x, y + 0.05, z);

    const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.4, 0.06, 10, 36),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    ring.rotation.x = Math.PI / 2;
    group.add(ring);

    checkpoints.push({
        group,
        ring,
        pos: new THREE.Vector3(x, y + 0.5, z),
        label,
        sectorIdx,
        nextObjective,
        triggered: false
    });
}

function createPortalGate(x, y, z, colorHex = 0xf43f5e, unlocked = false, onWarp = null) {
    const portalGroup = trackWorldObj(new THREE.Group());
    portalGroup.position.set(x, y, z);
    const torus = new THREE.Mesh(
        new THREE.TorusGeometry(2.3, 0.22, 16, 48),
        new THREE.MeshBasicMaterial({ color: colorHex })
    );
    portalGroup.add(torus);

    const pCore = new THREE.Mesh(
        new THREE.CircleGeometry(2.05, 32),
        new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
    );
    portalGroup.add(pCore);
    const pHalo = attachGlowHalo(portalGroup, colorHex, 7.5, 0);

    return { group: portalGroup, torus, core: pCore, halo: pHalo, unlocked, onWarp };
}

function buildHandcraftedCampaign() {
    clearWorldObjects();

    addPlatform(0, 0.6, 0, 16, 1.2, 16, matTrimCyan);
    addEnergyCore(-4.8, 1.9, -4.5);
    addEnergyCore(4.8, 1.9, -4.5);

    addPlatform(0, 0.6, -16, 8, 1.2, 10, matTrimCyan);
    addPlatform(0, 1.4, -29, 12, 1.2, 12, matTrimCyan);
    addEnergyCore(0, 2.7, -29);

    const gate1 = addBarrierGate(0, 1.4, -34.2, 11.5, 4.2, 0.45);
    addEnergyPylonSwitch(-4.2, 1.4, -27.5, () => {
        gate1.open = true;
        sfx.playPuzzleChime(2);
        showToast('PLASMA GATE LOWERED', 'Proceed to the Kinetic Launch Deck!');
        setObjective('RIDE THE JUMP PAD & HOVER-FERRY TO SECTOR 02');
    });

    addPlatform(0, 1.4, -44, 10, 1.2, 10, matTrimCyan);
    addJumpPad(0, 1.4, -45, 22.0);

    addPlatform(0, 6.2, -62, 12, 1.2, 14, matTrimGold);
    addEnergyCore(-3.5, 7.5, -62);
    addEnergyCore(3.5, 7.5, -62);

    addMovingPlatform(0, 5.5, -76, 0, 5.5, -104, 7.5, 1.0, 7.5, 1.25, matTrimPurple);
    addEnergyCore(0, 7.0, -90);

    addPlatform(0, 2.6, -124, 18, 1.4, 20, matTrimPurple);
    addCheckpoint(0, 2.6, -124, 'CP-02', 1, 'STEP ON BOTH FLOOR PRESSURE NODES TO OPEN THE BLAST GATE');

    const gate2 = addBarrierGate(0, 2.6, -133.2, 16, 4.4, 0.45, 0xa855f7);
    const nodeCoords = [[-5.5, -127], [5.5, -127]];
    const sector2Nodes = [];
    nodeCoords.forEach(([nx, nz]) => {
        const pad = trackWorldObj(new THREE.Mesh(
            new THREE.CylinderGeometry(1.4, 1.5, 0.22, 24),
            new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.7 })
        ));
        pad.position.set(nx, 2.71, nz);
        const halo = attachGlowHalo(pad, 0xfbbf24, 3.0, 0.25);
        const nodeObj = { pad, halo, x: nx, y: 2.6, z: nz, locked: false };
        sector2Nodes.push(nodeObj);
        pressurePlates.push({
            ...nodeObj,
            onStep: () => {
                if (nodeObj.locked) return;
                nodeObj.locked = true;
                nodeObj.pad.material.color.setHex(0x10b981);
                nodeObj.pad.material.emissive.setHex(0x059669);
                nodeObj.halo.material.color.setHex(0x34d399);
                sfx.playPuzzleChime(1);
                if (sector2Nodes.every(n => n.locked)) {
                    gate2.open = true;
                    sfx.playPuzzleChime(3);
                    showToast('BLAST GATE UNLOCKED', 'Dodge the sweeping foundry lasers ahead!');
                    setObjective('NAVIGATE THE FOUNDRY LASER GAUNTLET TO SECTOR 03');
                } else {
                    showToast('NODE 1/2 LOCKED', 'Step on the second pressure node!');
                }
            }
        });
    });

    addPlatform(0, 2.6, -152, 11, 1.2, 26, matTrimPurple);
    addLaserSweeper(0, 2.6, -145, 10.5, 'z', 4.5, 2.1);
    addLaserSweeper(0, 2.6, -158, 10.5, 'z', 4.5, 2.5);
    addEnergyCore(0, 4.0, -152);

    addPlatform(-12, 3.6, -172, 7, 1.2, 7, matTrimGold);
    addEnergyCore(-12, 4.9, -172);

    addPlatform(0, 2.6, -176, 10, 1.2, 14, matTrimPurple);
    addEnergyCore(0, 3.9, -176);

    addMovingPlatform(-5, 3.2, -193, 5, 3.2, -193, 6.5, 1.0, 6.5, 1.6, matTrimCyan);
    addMovingPlatform(5, 3.8, -208, -5, 3.8, -208, 6.5, 1.0, 6.5, 1.7, matTrimCyan);
    addEnergyCore(0, 5.2, -200);

    addPlatform(0, 4.2, -228, 12, 1.2, 18, matTrimPurple);
    addLaserSweeper(0, 4.2, -228, 11.5, 'z', 6.5, 2.4);
    addEnergyCore(0, 5.5, -233);

    addPlatform(0, 4.6, -254, 18, 1.4, 20, matTrimCyan);
    addCheckpoint(0, 4.6, -254, 'CP-03', 2, 'PUNCH CRYSTALS TO MATCH [CYAN • MAGENTA • GOLD]');

    const hardLightBridge = addPlatform(0, 4.6, -284, 6.5, 0.8, 32, matTrimGold);
    hardLightBridge.active = false;
    hardLightBridge.mesh.visible = false;
    hardLightBridge.trim.visible = false;

    const crystalPalette = [
        { name: 'CYAN', color: 0x0ea5e9, emissive: 0x0284c7 },
        { name: 'MAGENTA', color: 0xd946ef, emissive: 0xa21caf },
        { name: 'GOLD', color: 0xf59e0b, emissive: 0xd97706 }
    ];
    const monolithSpecs = [
        { x: -5.5, z: -260, startIdx: 1, targetIdx: 0 },
        { x: 0.0,  z: -261, startIdx: 2, targetIdx: 1 },
        { x: 5.5,  z: -260, startIdx: 0, targetIdx: 2 }
    ];
    const monoliths = monolithSpecs.map((spec) => {
        const group = trackWorldObj(new THREE.Group());
        group.position.set(spec.x, 4.6, spec.z);

        const plinth = new THREE.Mesh(
            new THREE.BoxGeometry(1.3, 1.2, 1.3),
            new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.4 })
        );
        plinth.position.y = 0.6;
        group.add(plinth);

        const targetRing = new THREE.Mesh(
            new THREE.TorusGeometry(0.55, 0.06, 8, 24),
            new THREE.MeshBasicMaterial({ color: crystalPalette[spec.targetIdx].color })
        );
        targetRing.rotation.x = Math.PI / 2;
        targetRing.position.y = 1.22;
        group.add(targetRing);

        const gem = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.62, 0),
            new THREE.MeshStandardMaterial({
                color: crystalPalette[spec.startIdx].color,
                emissive: crystalPalette[spec.startIdx].emissive,
                emissiveIntensity: 0.85
            })
        );
        gem.position.y = 2.05;
        group.add(gem);

        return { group, gem, stateIdx: spec.startIdx, targetIdx: spec.targetIdx, palette: crystalPalette };
    });

    crystalPuzzles.push({
        monoliths,
        solved: false,
        onSolved: () => {
            hardLightBridge.active = true;
            hardLightBridge.mesh.visible = true;
            hardLightBridge.trim.visible = true;
            sfx.playPuzzleChime(4);
            showToast('HARMONIC ALIGNMENT COMPLETE', 'Hard-light skybridge materialized!');
            setObjective('CROSS THE HARD-LIGHT SKYBRIDGE & BOARD THE LIFT');
        }
    });

    addEnergyCore(0, 6.0, -284);
    addPlatform(0, 4.6, -312, 14, 1.4, 16, matTrimCyan);
    addEnergyCore(-4.2, 6.0, -312);
    addEnergyCore(4.2, 6.0, -312);

    addMovingPlatform(0, 4.6, -330, 0, 11.2, -356, 8, 1.2, 8, 1.15, matTrimGold);
    addEnergyCore(0, 9.5, -343);

    addPlatform(0, 10.6, -372, 12, 1.2, 14, matTrimCyan);
    addEnergyCore(0, 12.0, -372);

    addPlatform(0, 10.6, -404, 22, 1.4, 28, matTrimGold);
    addCheckpoint(0, 10.6, -394, 'CP-04', 3, 'PUSH OR PUNCH BOTH ENERGY CUBES INTO FLOOR SOCKETS');

    const vaultGate = addBarrierGate(0, 10.6, -417.2, 20, 4.6, 0.5, 0xf59e0b);
    const cubePairs = [
        { cubePos: new THREE.Vector3(-5.0, 11.4, -402), socketPos: new THREE.Vector3(-6.5, 10.65, -412) },
        { cubePos: new THREE.Vector3(5.0, 11.4, -402), socketPos: new THREE.Vector3(6.5, 10.65, -412) }
    ];
    cubePairs.forEach((cfg) => {
        const socketRing = trackWorldObj(new THREE.Mesh(
            new THREE.RingGeometry(1.0, 1.45, 24),
            new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide })
        ));
        socketRing.rotation.x = -Math.PI / 2;
        socketRing.position.copy(cfg.socketPos);

        const cube = trackWorldObj(new THREE.Mesh(
            new THREE.BoxGeometry(1.55, 1.55, 1.55),
            new THREE.MeshStandardMaterial({
                color: 0x0ea5e9,
                emissive: 0x0284c7,
                emissiveIntensity: 0.65,
                metalness: 0.4,
                roughness: 0.3
            })
        ));
        cube.position.copy(cfg.cubePos);
        cube.castShadow = true;

        pushCubes.push({
            cube,
            socketRing,
            socketPos: cfg.socketPos,
            docked: false,
            onDock: () => {
                sfx.playPuzzleChime(2);
                if (pushCubes.every(c => c.docked)) {
                    vaultGate.open = true;
                    sfx.playPuzzleChime(4);
                    showToast('PRISM VAULT UNLOCKED', 'Collect the Vault Cores & ascend to Sector 05!');
                    setObjective('ADVANCE ACROSS THE VAULT BRIDGES TO SECTOR 05');
                } else {
                    showToast('CUBE 1/2 DOCKED', 'Dock the second Energy Cube!');
                }
            }
        });
    });

    addPlatform(0, 10.6, -432, 12, 1.2, 14, matTrimGold);
    addEnergyCore(-3.5, 12.0, -432);
    addEnergyCore(3.5, 12.0, -432);

    addPlatform(0, 11.4, -452, 8, 1.2, 16, matTrimPurple);
    addLaserSweeper(0, 11.4, -452, 7.6, 'z', 6.0, 2.6);
    addEnergyCore(0, 12.8, -452);

    addMovingPlatform(-4.5, 12.2, -472, 4.5, 12.2, -472, 6.5, 1.2, 6.5, 1.8, matTrimCyan);
    addPlatform(0, 13.0, -492, 10, 1.2, 16, matTrimGold);
    addEnergyCore(0, 14.4, -492);
    addJumpPad(0, 13.0, -497, 23.0);

    addPlatform(0, 13.6, -536, 22, 1.4, 24, matTrimCyan);
    addCheckpoint(0, 13.6, -536, 'CP-05', 4, 'ACTIVATE BOTH SPIRE PYLONS TO UNLOCK REACTOR OVERDRIVE');

    addEnergyCore(-6.5, 15.0, -536);
    addEnergyCore(6.5, 15.0, -536);

    addJumpPad(-6.5, 13.6, -542, 23.5);
    addJumpPad(6.5, 13.6, -542, 23.5);

    addPlatform(-9.5, 19.6, -566, 10, 1.2, 12, matTrimPurple);
    addEnergyCore(-9.5, 21.0, -566);

    addPlatform(9.5, 19.6, -566, 10, 1.2, 12, matTrimPurple);
    addEnergyCore(9.5, 21.0, -566);

    addPlatform(0, 19.6, -598, 22, 1.6, 28, matTrimGold);
    addLaserSweeper(0, 19.6, -590, 20, 'z', 5.0, 2.2);
    addEnergyCore(0, 21.2, -596);

    const spireGate = addBarrierGate(0, 19.6, -610, 16, 4.5, 0.45, 0x38bdf8);
    let spirePylonsLit = 0;
    const onSpirePylon = () => {
        spirePylonsLit++;
        sfx.playPuzzleChime(spirePylonsLit + 1);
        if (spirePylonsLit >= 2) {
            spireGate.open = true;
            showToast('OVERDRIVE BRIDGE OPEN', 'Cross to Sector 06 — Reactor Overdrive!');
            setObjective('CROSS THE JUMP PAD TO SECTOR 06');
        } else {
            showToast('SPIRE PYLON 1/2 LIT', 'Activate the opposite pylon!');
        }
    };
    addEnergyPylonSwitch(-7.5, 19.6, -602, onSpirePylon);
    addEnergyPylonSwitch(7.5, 19.6, -602, onSpirePylon);
    addJumpPad(0, 19.6, -613, 21.5);

    addPlatform(0, 20.6, -638, 18, 1.4, 20, matTrimPurple);
    addCheckpoint(0, 20.6, -638, 'CP-06', 5, 'PUNCH THE REACTOR OVERDRIVE PYLON & CROSS TO CITADEL APEX');
    addEnergyCore(-5.0, 22.0, -638);
    addEnergyCore(5.0, 22.0, -638);

    addMovingPlatform(-6.0, 21.5, -660, 6.0, 21.5, -660, 7.0, 1.2, 7.0, 2.1, matTrimCyan);
    addMovingPlatform(6.0, 22.5, -682, -6.0, 22.5, -682, 7.0, 1.2, 7.0, 2.2, matTrimGold);
    addEnergyCore(0, 24.0, -682);

    addPlatform(0, 23.6, -708, 16, 1.4, 22, matTrimPurple);
    addLaserSweeper(0, 23.6, -706, 14, 'z', 6.5, 2.8);
    addEnergyCore(0, 25.2, -714);

    const reactorGate = addBarrierGate(0, 23.6, -717.5, 15, 4.5, 0.45, 0xf59e0b);
    addEnergyPylonSwitch(0, 23.6, -712, () => {
        reactorGate.open = true;
        sfx.playPuzzleChime(3);
        showToast('REACTOR GATE OPEN', 'Leap onto the Citadel launch pad!');
        setObjective('LAUNCH TO SECTOR 07 — CITADEL APEX');
    });
    addJumpPad(0, 23.6, -720, 22.5);

    addPlatform(0, 24.6, -752, 24, 1.6, 32, matTrimGold);
    addCheckpoint(0, 24.6, -752, 'CP-07', 6, 'ACTIVATE BOTH SUMMIT PYLONS TO IGNITE THE ASCENSION PORTAL');
    addEnergyCore(-7.0, 26.2, -752);
    addEnergyCore(7.0, 26.2, -752);
    addEnergyCore(0, 26.2, -758);

    let apexPylonsLit = 0;
    const onApexPylon = () => {
        apexPylonsLit++;
        sfx.playPuzzleChime(apexPylonsLit + 1);
        if (apexPylonsLit >= 2 && ascensionPortal) {
            ascensionPortal.unlocked = true;
            ascensionPortal.torus.material.color.setHex(0x10b981);
            ascensionPortal.core.material.color.setHex(0x34d399);
            ascensionPortal.halo.material.color.setHex(0x34d399);
            showToast('CITADEL PORTAL IGNITED', 'Enter the emerald warp gate to complete ROBORMER!');
            setObjective('ENTER THE ASCENSION PORTAL AT CITADEL APEX');
        } else {
            showToast('APEX PYLON 1/2 LIT', 'Activate the second Citadel pylon!');
        }
    };
    addEnergyPylonSwitch(-8.0, 24.6, -756, onApexPylon);
    addEnergyPylonSwitch(8.0, 24.6, -756, onApexPylon);

    ascensionPortal = createPortalGate(0, 27.2, -764, 0xf43f5e, false, null);
    const coresTotalEl = document.getElementById('hud-cores-total');
    if (coresTotalEl) coresTotalEl.textContent = `/ ${energyCores.length}`;
}

// ==========================================
// 6B. FREE MODE, MINIGAMES & MAP BUILDER
// ==========================================
let activeWorldMode = 'CAMPAIGN';
let activeMinigameId = null;
let minigameScore = 0;
let minigameTarget = 0;
let minigameTimer = 0;
let raceStep = 0;

function setCounterHud(label, current, totalText) {
    document.getElementById('hud-counter-label').textContent = label;
    document.getElementById('hud-cores').textContent = current;
    document.getElementById('hud-cores-total').textContent = totalText;
}

function enterFreeMode() {
    sfx.ensureCtx();
    clearWorldObjects();
    activeWorldMode = 'FREEROAM';
    activeMinigameId = null;
    appMode = 'PLAYING';
    missionTime = 0;
    collectedCores = 0;

    addPlatform(0, 0.6, 0, 68, 1.8, 68, matTrimCyan);
    addPlatform(0, 6.2, -22, 16, 1.2, 12, matTrimPurple);
    addPlatform(-18, 8.2, 6, 14, 1.2, 14, matTrimGold);
    addPlatform(18, 10.2, 6, 14, 1.2, 14, matTrimGold);
    addJumpPad(0, 0.6, -12, 23.0);
    addJumpPad(-12, 0.6, 6, 24.0);
    addJumpPad(12, 0.6, 6, 25.5);

    for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        addEnergyCore(Math.cos(ang) * 20, 2.0 + (i % 3) * 2.4, Math.sin(ang) * 20);
    }

    const warp = createPortalGate(0, 3.0, -24, 0xf59e0b, true, () => {
        launchMinigame('random');
    });
    ascensionPortal = warp;

    activeCheckpoint = {
        pos: new THREE.Vector3(0, 1.2, 8),
        label: 'FREE-01',
        sectorIdx: 0,
        objective: 'FREE MODE • ROAM, TEST OPERATIVES, COLLECT CORES OR ENTER GOLD PORTAL'
    };
    respawnAtCheckpoint(true);

    menuPedestal.visible = false;
    document.getElementById('main-menu-overlay').classList.add('hidden');
    document.getElementById('builder-hud').classList.add('hidden');
    document.getElementById('game-hud').classList.remove('hidden');
    document.getElementById('hud-sector-tag').textContent = 'FREE MODE';
    document.getElementById('hud-sector-name').textContent = 'SKY SANDBOX ARENA';
    setCounterHud('ENERGY CORES', 0, `/ ${energyCores.length}`);
    setObjective(activeCheckpoint.objective);
    document.getElementById('hud-cp').textContent = 'FREE-01';
}

function launchMinigame(modeId) {
    sfx.ensureCtx();
    let chosen = modeId;
    if (modeId === 'random') {
        const pool = ['robormer1997', 'tictactoe', 'snakeladder', 'race', 'chickens', 'brawl', 'gunmode'];
        if (gameProgression.snowThrowUnlockedForever) pool.push('snowthrow');
        if (getEffectiveSeasonalEvent() === 'HALLOWEEN') pool.push('pumpkinblast');
        chosen = pool[Math.floor(Math.random() * pool.length)];
        showToast('RANDOM MINIGAME ROLLED', chosen.toUpperCase());
    }

    if (chosen === 'robormer1997') {
        const arcadeModal = document.getElementById('arcade-1997-modal');
        const arcadeHost = document.getElementById('arcade-1997-host');
        if (arcadeModal && arcadeHost) {
            arcadeModal.classList.remove('hidden');
            arcade1997.mount(arcadeHost, 'modal');
        }
        return;
    }

    if (chosen === 'snowthrow' && !gameProgression.snowThrowUnlockedForever) {
        showToast('LOCKED GAMEMODE', 'Buy Snow Throw forever for 1000 Snowballs in Snow Shop!');
        return;
    }

    if (chosen === 'pumpkinblast' && getEffectiveSeasonalEvent() !== 'HALLOWEEN') {
        showToast('HALLOWEEN EXCLUSIVE', 'Pumpkin Blast is only available during Halloween!');
        return;
    }

    activeMinigameId = chosen;

    if (chosen === 'tictactoe' || chosen === 'snakeladder') {
        openBoardGameModal(chosen);
        return;
    }

    clearWorldObjects();
    activeWorldMode = 'MINIGAME';
    appMode = 'PLAYING';
    missionTime = 0;
    minigameScore = 0;
    raceStep = 0;

    menuPedestal.visible = false;
    document.getElementById('main-menu-overlay').classList.add('hidden');
    document.getElementById('builder-hud').classList.add('hidden');
    document.getElementById('board-game-modal').classList.add('hidden');
    document.getElementById('game-hud').classList.remove('hidden');
    document.getElementById('hud-sector-tag').textContent = 'GAMEMODE';
    document.getElementById('hud-cp').textContent = chosen.toUpperCase();
    document.getElementById('touch-punch-label').textContent = 'PUNCH';

    if (chosen === 'race') {
        document.getElementById('hud-sector-name').textContent = 'SKY SPRINT RACE';
        setObjective('PASS ALL 4 SKY GATES AS FAST AS POSSIBLE!');
        minigameTarget = 4;
        setCounterHud('GATES', 0, '/ 4');

        addPlatform(0, 0.6, 0, 16, 1.2, 24, matTrimCyan);
        addPlatform(0, 1.4, -34, 14, 1.2, 34, matTrimPurple);
        addJumpPad(0, 1.4, -49, 22.0);
        addPlatform(0, 6.2, -74, 16, 1.2, 34, matTrimGold);
        addPlatform(0, 7.2, -110, 18, 1.4, 22, matTrimCyan);

        const gatePositions = [
            new THREE.Vector3(0, 2.2, -10),
            new THREE.Vector3(0, 3.0, -40),
            new THREE.Vector3(0, 7.8, -74),
            new THREE.Vector3(0, 8.8, -110)
        ];
        gatePositions.forEach((gp, idx) => {
            const ring = trackWorldObj(new THREE.Mesh(
                new THREE.TorusGeometry(2.3, 0.14, 12, 32),
                new THREE.MeshBasicMaterial({ color: idx === 3 ? 0x10b981 : 0x38bdf8 })
            ));
            ring.position.copy(gp);
            raceGates.push({ pos: gp, ring, passed: false });
        });

        activeCheckpoint = { pos: new THREE.Vector3(0, 1.0, 6), label: 'RACE-0', sectorIdx: 0, objective: 'PASS ALL 4 SKY GATES!' };
        respawnAtCheckpoint(true);
    } else if (chosen === 'chickens') {
        document.getElementById('hud-sector-name').textContent = 'CATCH THE CHICKENS';
        setObjective('CHASE & PUNCH SCURRYING CYBER-CHICKENS!');
        minigameTarget = 8;
        minigameTimer = 45;
        setCounterHud('CAUGHT', 0, '/ 8');

        addPlatform(0, 0.6, 0, 44, 1.5, 44, matTrimGold);
        addJumpPad(0, 0.6, 0, 20.5);

        for (let i = 0; i < 8; i++) {
            const cGroup = trackWorldObj(new THREE.Group());
            const body = new THREE.Mesh(
                new THREE.SphereGeometry(0.42, 12, 12),
                new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xeab308, emissiveIntensity: 0.45 })
            );
            body.scale.set(0.9, 0.85, 1.25);
            body.position.y = 0.45;
            cGroup.add(body);

            const crest = new THREE.Mesh(
                new THREE.BoxGeometry(0.16, 0.22, 0.28),
                new THREE.MeshBasicMaterial({ color: 0xf43f5e })
            );
            crest.position.set(0, 0.9, 0.14);
            cGroup.add(crest);

            const ang = (i / 8) * Math.PI * 2;
            cGroup.position.set(Math.cos(ang) * 11, 0.6, Math.sin(ang) * 11);
            chickens.push({
                group: cGroup,
                vel: new THREE.Vector3((Math.random() - 0.5) * 8, 0, (Math.random() - 0.5) * 8),
                turnTimer: Math.random() * 1.2,
                caught: false
            });
        }

        activeCheckpoint = { pos: new THREE.Vector3(0, 1.0, 4), label: 'CHKN-1', sectorIdx: 0, objective: 'CHASE & PUNCH CYBER-CHICKENS!' };
        respawnAtCheckpoint(true);
    } else if (chosen === 'brawl') {
        document.getElementById('hud-sector-name').textContent = 'VOID BRAWL';
        setObjective('PUNCH OR DASH RIVALS OFF THE ARENA PLATFORM!');
        minigameTarget = 5;
        minigameTimer = 60;
        setCounterHud('RING KOs', 0, '/ 5');

        addPlatform(0, 1.0, 0, 26, 1.6, 26, matTrimPurple);
        for (let i = 0; i < 3; i++) {
            const botMesh = trackWorldObj(new THREE.Mesh(
                new THREE.BoxGeometry(1.05, 1.8, 0.8),
                new THREE.MeshStandardMaterial({
                    color: [0xf43f5e, 0xf59e0b, 0xa855f7][i],
                    emissive: 0x1e293b,
                    roughness: 0.35
                })
            ));
            const ang = (i / 3) * Math.PI * 2;
            botMesh.position.set(Math.cos(ang) * 6.5, 1.9, Math.sin(ang) * 6.5);
            botMesh.castShadow = true;
            brawlBots.push({
                mesh: botMesh,
                vel: new THREE.Vector3(0, 0, 0),
                respawnTimer: 0
            });
        }

        activeCheckpoint = { pos: new THREE.Vector3(0, 1.4, 3), label: 'RING-1', sectorIdx: 0, objective: 'PUNCH RIVALS OFF THE ARENA!' };
        respawnAtCheckpoint(true);
    } else if (chosen === 'gunmode') {
        document.getElementById('hud-sector-name').textContent = 'GUN MODE (ARENA SHOOTER)';
        setObjective('FIRE PROJECTILES AT RIVAL BOTS & USE COVER / BLOCK!');
        minigameTarget = 10;
        setCounterHud('KILLS', 0, '/ 10');
        gunModeState = { hp: 100, maxHp: 100, kills: 0, fireCooldown: 0, blocking: false, projectileType: 'bolt' };

        addPlatform(0, 1.0, 0, 46, 1.6, 46, matTrimCyan);
        const coverSpecs = [
            [-11, 1.0, -4, 5.5, 4.2, 5.5, matTrimCyan],
            [11, 1.0, -4, 5.5, 4.2, 5.5, matTrimCyan],
            [-6, 1.0, -14, 5.0, 3.2, 4.5, matTrimPurple],
            [6, 1.0, -14, 5.0, 3.2, 4.5, matTrimPurple],
            [0, 1.0, -18, 6.5, 5.5, 3.0, matTrimGold]
        ];
        coverSpecs.forEach(([cx, cy, cz, cw, ch, cd, trim]) => {
            addPlatform(cx, cy + ch, cz, cw, ch, cd, trim);
        });

        for (let i = 0; i < 4; i++) {
            const rivalGroup = trackWorldObj(new THREE.Group());
            const body = new THREE.Mesh(
                new THREE.BoxGeometry(1.05, 1.55, 0.95),
                new THREE.MeshStandardMaterial({
                    color: [0xf43f5e, 0x38bdf8, 0x10b981, 0xf59e0b][i],
                    emissive: 0x1e293b,
                    roughness: 0.35
                })
            );
            body.position.y = 0.85;
            body.castShadow = true;
            rivalGroup.add(body);

            const ang = (i / 4) * Math.PI * 2;
            rivalGroup.position.set(Math.cos(ang) * 10, 1.0, -6 + Math.sin(ang) * 8);
            brawlBots.push({
                mesh: rivalGroup,
                vel: new THREE.Vector3(0, 0, 0),
                hp: 60,
                shootTimer: 1.1 + i * 0.45,
                respawnTimer: 0,
                isGunRival: true
            });
        }

        activeCheckpoint = { pos: new THREE.Vector3(0, 1.4, 10), label: 'GUN-01', sectorIdx: 0, objective: 'FIRE AT RIVAL BOTS & USE COVER!' };
        respawnAtCheckpoint(true);
    } else if (chosen === 'snowthrow') {
        document.getElementById('hud-sector-name').textContent = 'SNOW THROW';
        document.getElementById('touch-punch-label').textContent = 'SNOWBALL';
        setObjective('THROW SNOWBALLS AT EACH OTHER, RUN & DODGE — NO WIN, JUST CHAOS!');
        setCounterHud('HITS LANDED', 0, '∞');
        gunModeState = { hp: 100, maxHp: 100, kills: 0, fireCooldown: 0, blocking: false, projectileType: 'snowball' };

        addPlatform(0, 0.8, 0, 52, 1.4, 52, matTrimCyan);
        addPlatform(-12, 0.8, -10, 6, 3.2, 6, matTrimCyan);
        addPlatform(12, 0.8, -10, 6, 3.2, 6, matTrimCyan);
        addPlatform(0, 0.8, 12, 7, 3.0, 5, matTrimPurple);

        for (let i = 0; i < 3; i++) {
            const peerGroup = trackWorldObj(new THREE.Group());
            const body = new THREE.Mesh(
                new THREE.BoxGeometry(1.0, 1.6, 0.9),
                new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x0284c7, emissiveIntensity: 0.35 })
            );
            body.position.y = 0.85;
            peerGroup.add(body);
            const ang = (i / 3) * Math.PI * 2;
            peerGroup.position.set(Math.cos(ang) * 11, 0.8, Math.sin(ang) * 11);
            brawlBots.push({
                mesh: peerGroup,
                vel: new THREE.Vector3(0, 0, 0),
                hp: 999,
                shootTimer: 0.9 + i * 0.4,
                respawnTimer: 0,
                isGunRival: true,
                isSnowThrower: true
            });
        }

        activeCheckpoint = { pos: new THREE.Vector3(0, 1.2, 4), label: 'SNOW-01', sectorIdx: 0, objective: 'THROW SNOWBALLS, RUN & DODGE — NO WIN!' };
        respawnAtCheckpoint(true);
    } else if (chosen === 'pumpkinblast') {
        document.getElementById('hud-sector-name').textContent = 'PUMPKIN BLAST (HALLOWEEN)';
        document.getElementById('touch-punch-label').textContent = '🎃 BLAST';
        setObjective('PUMPKIN GUN READY — BLAST PUMPKINS AT HAUNTED TARGETS & RIVALS!');
        setCounterHud('🎃 BLASTED', 0, '∞');
        gunModeState = { hp: 100, maxHp: 100, kills: 0, fireCooldown: 0, blocking: false, projectileType: 'pumpkin' };

        addPlatform(0, 0.8, 0, 50, 1.5, 50, matTrimGold);
        addPlatform(-10, 0.8, -12, 6, 3.6, 6, matTrimGold);
        addPlatform(10, 0.8, -12, 6, 3.6, 6, matTrimGold);

        const pGun = new THREE.Group();
        const gunBody = new THREE.Mesh(
            new THREE.BoxGeometry(0.45, 0.45, 1.15),
            new THREE.MeshStandardMaterial({ color: 0xea580c, emissive: 0xc2410c, emissiveIntensity: 0.65 })
        );
        gunBody.position.set(0.68, 1.35, 0.45);
        pGun.add(gunBody);
        const stem = new THREE.Mesh(
            new THREE.CylinderGeometry(0.08, 0.1, 0.22, 8),
            new THREE.MeshStandardMaterial({ color: 0x16a34a })
        );
        stem.position.set(0.68, 1.64, 0.25);
        pGun.add(stem);
        player.group.add(pGun);
        worldObjects.push(pGun);

        for (let i = 0; i < 4; i++) {
            const rivalGroup = trackWorldObj(new THREE.Group());
            const body = new THREE.Mesh(
                new THREE.BoxGeometry(1.1, 1.65, 1.0),
                new THREE.MeshStandardMaterial({ color: 0x581c87, emissive: 0x7e22ce, emissiveIntensity: 0.45 })
            );
            body.position.y = 0.85;
            rivalGroup.add(body);
            const ang = (i / 4) * Math.PI * 2;
            rivalGroup.position.set(Math.cos(ang) * 11, 0.8, -8 + Math.sin(ang) * 8);
            brawlBots.push({
                mesh: rivalGroup,
                vel: new THREE.Vector3(0, 0, 0),
                hp: 60,
                shootTimer: 1.2 + i * 0.4,
                respawnTimer: 0,
                isGunRival: true
            });
        }

        activeCheckpoint = { pos: new THREE.Vector3(0, 1.2, 8), label: 'PUMP-01', sectorIdx: 0, objective: 'PUMPKIN GUN READY — SHOOT PUMPKINS!' };
        respawnAtCheckpoint(true);
    }
}

let tttBoard = Array(9).fill(null);
let tttDone = false;
let snlPlayerPos = 1;
let snlBotPos = 1;
let snlDone = false;

function openBoardGameModal(gameType) {
    activeMinigameId = gameType;
    const modal = document.getElementById('board-game-modal');
    const titleEl = document.getElementById('board-game-title');
    const gridEl = document.getElementById('board-game-grid');
    const statusEl = document.getElementById('board-game-status');
    const actionBtn = document.getElementById('board-game-action');
    modal.classList.remove('hidden');

    if (gameType === 'tictactoe') {
        tttBoard = Array(9).fill(null);
        tttDone = false;
        titleEl.textContent = 'ROBORMER TIC TAC TOE';
        statusEl.textContent = 'YOUR TURN (X) — TAP A SQUARE';
        actionBtn.textContent = 'RESET BOARD';
        gridEl.className = 'grid grid-cols-3 gap-2 max-w-[260px] mx-auto';
        renderTicTacToe();
    } else {
        snlPlayerPos = 1;
        snlBotPos = 1;
        snlDone = false;
        titleEl.textContent = 'SNAKE & LADDER (1 → 25)';
        statusEl.textContent = 'YOU: TILE 1 • BOT: TILE 1 — ROLL DICE!';
        actionBtn.textContent = 'ROLL DICE 🎲';
        gridEl.className = 'grid grid-cols-5 gap-1 max-w-[300px] mx-auto';
        renderSnakeLadder();
    }
}

function checkTttWinner(b) {
    const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    for (const [a, c, d] of lines) {
        if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
    }
    return b.every(Boolean) ? 'DRAW' : null;
}

function renderTicTacToe() {
    const gridEl = document.getElementById('board-game-grid');
    const statusEl = document.getElementById('board-game-status');
    gridEl.innerHTML = '';

    tttBoard.forEach((cell, idx) => {
        const btn = document.createElement('button');
        btn.className = 'h-20 rounded-2xl cyber-card font-cyber text-2xl font-black flex items-center justify-center cursor-pointer ' +
            (cell === 'X' ? 'text-sky-400 border-sky-400' : cell === 'O' ? 'text-rose-400 border-rose-400' : 'text-slate-500');
        btn.textContent = cell || '';
        btn.addEventListener('click', () => {
            if (tttDone || tttBoard[idx]) return;
            tttBoard[idx] = 'X';
            sfx.playPuzzleChime(1);
            let res = checkTttWinner(tttBoard);
            if (!res) {
                const openIndices = tttBoard.map((v, i) => v ? null : i).filter(v => v !== null);
                if (openIndices.length) {
                    const aiPick = openIndices[Math.floor(Math.random() * openIndices.length)];
                    tttBoard[aiPick] = 'O';
                    res = checkTttWinner(tttBoard);
                }
            }
            if (res === 'X') {
                tttDone = true;
                statusEl.textContent = 'YOU (X) WIN THE MATCH!';
                sfx.playCorePickup();
                fadeToAction('Dance', 0.15);
            } else if (res === 'O') {
                tttDone = true;
                statusEl.textContent = 'BOT (O) WINS — TRY AGAIN!';
            } else if (res === 'DRAW') {
                tttDone = true;
                statusEl.textContent = 'DRAW GAME!';
            } else {
                statusEl.textContent = 'YOUR TURN (X)';
            }
            renderTicTacToe();
        });
        gridEl.appendChild(btn);
    });
}

function renderSnakeLadder() {
    const gridEl = document.getElementById('board-game-grid');
    gridEl.innerHTML = '';
    const ladders = { 3: 11, 7: 17, 13: 22 };
    const snakes = { 12: 4, 19: 8, 24: 14 };

    for (let tileNum = 25; tileNum >= 1; tileNum--) {
        const cell = document.createElement('div');
        const hasPlayer = snlPlayerPos === tileNum;
        const hasBot = snlBotPos === tileNum;
        const tag = hasPlayer ? 'YOU' : hasBot ? 'BOT' : (ladders[tileNum] ? `↑${ladders[tileNum]}` : snakes[tileNum] ? `↓${snakes[tileNum]}` : '');
        cell.className = 'h-12 rounded-xl border text-[10px] font-cyber flex flex-col items-center justify-center ' +
            (hasPlayer ? 'bg-sky-500/35 border-sky-400 text-white font-bold' :
                hasBot ? 'bg-rose-500/30 border-rose-400 text-rose-200' :
                    'bg-slate-900/80 border-slate-700/70 text-slate-300');
        cell.innerHTML = `<span>${tileNum}</span><span class="text-[8px] text-amber-300">${tag}</span>`;
        gridEl.appendChild(cell);
    }
}

function stepSnakeLadderDice() {
    const statusEl = document.getElementById('board-game-status');
    if (snlDone) {
        openBoardGameModal('snakeladder');
        return;
    }
    const ladders = { 3: 11, 7: 17, 13: 22 };
    const snakes = { 12: 4, 19: 8, 24: 14 };

    const roll = Math.floor(Math.random() * 6) + 1;
    sfx.playPuzzleChime(roll % 4);
    snlPlayerPos = Math.min(25, snlPlayerPos + roll);
    if (ladders[snlPlayerPos]) snlPlayerPos = ladders[snlPlayerPos];
    else if (snakes[snlPlayerPos]) snlPlayerPos = snakes[snlPlayerPos];

    if (snlPlayerPos >= 25) {
        snlDone = true;
        statusEl.textContent = `ROLLED ${roll} — YOU HIT 25 & WON!`;
        sfx.playCorePickup();
        fadeToAction('Dance', 0.15);
    } else {
        const botRoll = Math.floor(Math.random() * 6) + 1;
        snlBotPos = Math.min(25, snlBotPos + botRoll);
        if (ladders[snlBotPos]) snlBotPos = ladders[snlBotPos];
        else if (snakes[snlBotPos]) snlBotPos = snakes[snlBotPos];

        if (snlBotPos >= 25) {
            snlDone = true;
            statusEl.textContent = `YOU ROLLED ${roll} (TILE ${snlPlayerPos}) • BOT HIT 25!`;
        } else {
            statusEl.textContent = `YOU: ${roll} → TILE ${snlPlayerPos} | BOT: ${botRoll} → TILE ${snlBotPos}`;
        }
    }
    renderSnakeLadder();
}

const builderState = {
    blockType: 'platform',
    elevation: 1.0,
    cursorZOffset: -3.5,
    items: [],
    cursorMesh: null
};

function ensureBuilderCursor() {
    if (!builderState.cursorMesh) {
        builderState.cursorMesh = trackWorldObj(new THREE.Mesh(
            new THREE.BoxGeometry(2.2, 0.22, 2.2),
            new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.45 })
        ));
    }
    builderState.cursorMesh.visible = (activeWorldMode === 'BUILDER');
}

function spawnBuilderBlock(item) {
    if (item.type === 'platform') {
        addPlatform(item.x, item.y, item.z, 6.5, 1.0, 6.5, matTrimCyan);
    } else if (item.type === 'jumppad') {
        addJumpPad(item.x, item.y, item.z, 22.5);
    } else if (item.type === 'core') {
        addEnergyCore(item.x, item.y + 1.2, item.z);
    } else if (item.type === 'pylon') {
        addEnergyPylonSwitch(item.x, item.y, item.z, () => sfx.playPuzzleChime(2));
    } else if (item.type === 'goal') {
        const goal = createPortalGate(item.x, item.y + 2.2, item.z, 0x10b981, true, () => {
            showToast('CUSTOM GOAL REACHED!', 'Great build!');
        });
        ascensionPortal = goal;
    }
}

function refreshBuilderCount() {
    const lbl = document.getElementById('builder-count-label');
    if (lbl) lbl.textContent = `${builderState.items.length} PLACED BLOCKS`;
}

function enterMapBuilder(existingItems = null) {
    sfx.ensureCtx();
    clearWorldObjects();
    activeWorldMode = 'BUILDER';
    activeMinigameId = null;
    appMode = 'PLAYING';
    builderState.items = [];
    builderState.elevation = 1.0;

    addPlatform(0, 0.6, 0, 24, 1.4, 24, matTrimCyan);
    ensureBuilderCursor();

    if (Array.isArray(existingItems)) {
        existingItems.forEach((it) => {
            builderState.items.push({ ...it });
            spawnBuilderBlock(it);
        });
    }

    player.position.set(0, 1.0, 2);
    player.velocity.set(0, 0, 0);
    player.group.position.copy(player.position);
    refreshBuilderCount();

    menuPedestal.visible = false;
    document.getElementById('main-menu-overlay').classList.add('hidden');
    document.getElementById('game-hud').classList.add('hidden');
    document.getElementById('builder-hud').classList.remove('hidden');
    showToast('3D MAP BUILDER ACTIVE', 'Tap + PLACE to drop blocks at your cursor');
}

function getSavedCustomMaps() {
    try {
        const raw = localStorage.getItem('robormer_custom_maps_v1');
        return raw ? JSON.parse(raw) : [];
    } catch (_) {
        return [];
    }
}

function saveCurrentBuilderMap() {
    const title = (document.getElementById('builder-map-title').value || '').trim() || `Robormer Map ${getSavedCustomMaps().length + 1}`;
    const maps = getSavedCustomMaps();
    maps.unshift({
        id: 'map_' + Date.now(),
        title,
        items: builderState.items.slice()
    });
    try {
        localStorage.setItem('robormer_custom_maps_v1', JSON.stringify(maps.slice(0, 10)));
    } catch (_) {}
    renderCustomMapsUI();
    showToast('MAP SAVED', `"${title}" saved to browser storage`);
}

function renderCustomMapsUI() {
    const lists = [document.getElementById('custom-map-list'), document.getElementById('builder-panel-saved-list')];
    const maps = getSavedCustomMaps();
    lists.forEach((container) => {
        if (!container) return;
        container.innerHTML = '';
        if (!maps.length) {
            container.innerHTML = `<div class="text-[11px] text-slate-400">No custom maps saved yet.</div>`;
            return;
        }
        maps.forEach((m) => {
            const row = document.createElement('div');
            row.className = 'cyber-card p-2 rounded-xl flex items-center justify-between gap-2';
            row.innerHTML = `
                <div>
                    <div class="text-xs font-bold text-white">${m.title}</div>
                    <div class="text-[10px] text-slate-400">${m.items.length} blocks</div>
                </div>
                <div class="flex gap-1">
                    <button class="load-custom-play px-2.5 py-1 rounded bg-sky-500 text-slate-950 font-cyber text-[10px] font-bold cursor-pointer">PLAY</button>
                    <button class="load-custom-edit px-2.5 py-1 rounded bg-slate-800 text-cyan-300 font-cyber text-[10px] font-bold cursor-pointer">EDIT</button>
                </div>
            `;
            row.querySelector('.load-custom-play').addEventListener('click', () => {
                enterMapBuilder(m.items);
                document.getElementById('builder-playtest-btn').click();
            });
            row.querySelector('.load-custom-edit').addEventListener('click', () => enterMapBuilder(m.items));
            container.appendChild(row);
        });
    });
}

// ==========================================
// 7. APP STATE, MENU NAVIGATION & HUD HELPERS
// ==========================================
let appMode = 'MENU';
let activeCheckpoint = {
    pos: SECTORS[0].spawn.clone(),
    label: 'CP-01',
    sectorIdx: 0,
    objective: SECTORS[0].objective
};
let collectedCores = 0;
let missionTime = 0;
let toastTimeout = null;

function setObjective(text) {
    document.getElementById('hud-objective').textContent = text;
}

function showToast(title, sub) {
    const banner = document.getElementById('toast-banner');
    document.getElementById('toast-title').textContent = title;
    document.getElementById('toast-sub').textContent = sub;
    banner.classList.remove('hidden');
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => banner.classList.add('hidden'), 3400);
}

function updateSectorHUD(sectorIdx) {
    const sec = SECTORS[sectorIdx] || SECTORS[0];
    document.getElementById('hud-sector-tag').textContent = sec.tag;
    document.getElementById('hud-sector-name').textContent = sec.name;
}

function deployToSector(sectorIdx) {
    sfx.ensureCtx();
    if (activeWorldMode !== 'CAMPAIGN' || platforms.length < 10) {
        buildHandcraftedCampaign();
    }
    activeWorldMode = 'CAMPAIGN';
    activeMinigameId = null;
    document.getElementById('touch-punch-label').textContent = 'PUNCH';
    if (builderState.cursorMesh) builderState.cursorMesh.visible = false;

    const sec = SECTORS[sectorIdx] || SECTORS[0];
    activeCheckpoint = {
        pos: sec.spawn.clone(),
        label: sec.cpLabel,
        sectorIdx: sec.id,
        objective: sec.objective
    };
    if (sectorIdx === 0) {
        missionTime = 0;
        collectedCores = 0;
    }
    respawnAtCheckpoint(true);

    appMode = 'PLAYING';
    menuPedestal.visible = false;
    document.getElementById('main-menu-overlay').classList.add('hidden');
    document.getElementById('builder-hud').classList.add('hidden');
    document.getElementById('board-game-modal').classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
    document.getElementById('game-hud').classList.remove('hidden');

    updateSectorHUD(sec.id);
    setCounterHud('ENERGY CORES', collectedCores, `/ ${energyCores.length}`);
    setObjective(sec.objective);
    document.getElementById('hud-cp').textContent = sec.cpLabel;
}

function respawnAtCheckpoint(silent = false) {
    player.position.copy(activeCheckpoint.pos);
    player.velocity.set(0, 0, 0);
    player.rotationY = Math.PI;
    player.group.position.copy(player.position);
    player.group.rotation.y = player.rotationY;
    player.grounded = false;
    player.jumpsRemaining = currentChar.maxJumps || 2;
    player.dashTimer = 0;
    player.invulnTimer = 1.0;
    camOrbit.yaw = 0;
    camOrbit.pitch = 0.34;
    if (!silent) {
        sfx.playDamage();
        showToast('RESPAWNED AT ' + activeCheckpoint.label, 'Keep pushing forward, Operative!');
    }
}

function returnToMainMenu() {
    arcade1997.unmount();
    document.getElementById('arcade-1997-modal')?.classList.add('hidden');

    appMode = 'MENU';
    activeWorldMode = 'MENU';
    activeMinigameId = null;
    document.getElementById('touch-punch-label').textContent = 'PUNCH';
    if (builderState.cursorMesh) builderState.cursorMesh.visible = false;

    if (platforms.length < 10) {
        buildHandcraftedCampaign();
    }

    menuPedestal.visible = true;
    player.position.set(0, 0.96, 0);
    player.velocity.set(0, 0, 0);
    player.rotationY = 0;
    player.group.position.copy(player.position);
    player.group.rotation.y = 0;
    fadeToAction('Idle', 0.2);

    document.getElementById('game-hud').classList.add('hidden');
    document.getElementById('builder-hud').classList.add('hidden');
    document.getElementById('board-game-modal').classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
    document.getElementById('main-menu-overlay').classList.remove('hidden');
    syncAllProgressionUI();
}

const netClient = new RobormerNetClient(
    (sender, text) => {
        const log = document.getElementById('mp-chat-log');
        if (!log) return;
        const line = document.createElement('div');
        line.innerHTML = `<span class="text-sky-400">[${sender}]</span> ${text}`;
        log.appendChild(line);
        log.scrollTop = log.scrollHeight;
    },
    (names, isJoined, transportLabel) => {
        const statusLabel = document.getElementById('mp-status-label');
        const peerList = document.getElementById('mp-peer-list');
        const menuBadge = document.getElementById('mp-menu-badge');
        const liveCount = netClient.getLivePlayerCount();
        if (statusLabel) {
            statusLabel.textContent = isJoined
                ? `IN ROOM ${netClient.room} • ${transportLabel} (${liveCount} LIVE)`
                : `STANDBY • ${transportLabel}`;
            statusLabel.className = isJoined ? 'font-cyber text-emerald-300' : 'font-cyber text-amber-300';
        }
        if (peerList) {
            peerList.textContent = names.length ? names.join(', ') : 'SquadBot-Vex [Bot]';
        }
        if (menuBadge) {
            menuBadge.textContent = isJoined ? `${netClient.room} (${liveCount}P)` : `SQUAD ${gameProgression.squad.members.length}/3`;
        }
        renderServerBrowserUI();
    }
);

function renderServerBrowserUI() {
    const browserEl = document.getElementById('mp-server-browser');
    if (!browserEl) return;
    browserEl.innerHTML = '';

    SERVER_DIRECTORY.forEach((srv) => {
        const isCurrent = netClient.joinedServer && netClient.room === srv.room;
        const card = document.createElement('div');
        card.className = `p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
            isCurrent ? 'bg-emerald-950/50 border-emerald-400/60' : 'bg-slate-950/80 border-slate-800'
        }`;
        card.innerHTML = `
            <div>
                <div class="font-cyber text-[11px] font-bold text-white">${srv.name}</div>
                <div class="text-[10px] font-mono text-slate-400">Room: <span class="text-sky-300">${srv.room}</span> • ${srv.map} • ${srv.ping}</div>
            </div>
            <button class="join-srv-btn px-3 py-1.5 rounded-lg font-cyber text-[10px] font-extrabold cursor-pointer ${
                isCurrent ? 'bg-emerald-400 text-slate-950' : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
            }">
                ${isCurrent ? 'JOINED ✓' : 'JOIN'}
            </button>
        `;
        card.querySelector('.join-srv-btn').addEventListener('click', () => {
            document.getElementById('mp-room-input').value = srv.room;
            gameProgression.serverMode = srv.mode;
            saveProgressionState();
            renderSquadAndLobbyUI();
            const invCode = document.getElementById('mp-one-time-invite-input')?.value || '';
            const ok = netClient.joinServer(
                document.getElementById('mp-ws-url').value,
                srv.room,
                document.getElementById('mp-name-input').value,
                invCode,
                srv.mode
            );
            if (ok && appMode === 'MENU') {
                enterFreeMode();
            }
        });
        browserEl.appendChild(card);
    });
}

function renderMinigamesCatalog() {
    const mgList = document.getElementById('minigame-list');
    if (!mgList) return;
    mgList.innerHTML = '';

    const activeSeason = getEffectiveSeasonalEvent();
    const minigameCatalog = [
        { id: 'robormer1997', name: 'ROBORMER 1997', tag: '2D PIXEL', desc: 'Pixelated 1997 arcade edition! Jump, dash & blast drones across waves.', available: true },
        { id: 'tictactoe', name: 'TIC TAC TOE', tag: 'BOARD', desc: '3x3 tactical cyber-grid against smart AI.', available: true },
        { id: 'snakeladder', name: 'SNAKE & LADDER', tag: 'BOARD', desc: 'Roll dice, climb energy ladders & dodge snakes to tile 25.', available: true },
        { id: 'race', name: 'SKY SPRINT RACE', tag: '3D TRACK', desc: 'Sprint, dash & hit jump pads through 4 sky gates.', available: true },
        { id: 'chickens', name: 'CATCH THE CHICKENS', tag: '3D CHASE', desc: 'Chase & punch 8 scurrying cyber-chickens on the arena.', available: true },
        { id: 'brawl', name: 'VOID BRAWL', tag: '3D ARENA', desc: 'Punch & dash rival bots off the floating platform.', available: true },
        { id: 'gunmode', name: 'GUN MODE (ARENA)', tag: 'SHOOTER', desc: 'Fire energy bolts behind cover, block incoming shots, and rack up KOs.', available: true },
        {
            id: 'snowthrow',
            name: 'SNOW THROW',
            tag: gameProgression.snowThrowUnlockedForever ? 'UNLOCKED FOREVER' : '1000 SB SHOP',
            desc: 'Throw snowballs at each other, run & dodge — no win, pure snowball fun.',
            available: gameProgression.snowThrowUnlockedForever
        },
        {
            id: 'pumpkinblast',
            name: 'PUMPKIN BLAST 🎃',
            tag: activeSeason === 'HALLOWEEN' ? 'HALLOWEEN LIVE' : 'HALLOWEEN ONLY',
            desc: 'Pumpkin-colored blaster gun that shoots out pumpkins. Only available during Halloween.',
            available: activeSeason === 'HALLOWEEN'
        },
        { id: 'random', name: 'RANDOM MINIGAME', tag: 'WILDCARD', desc: 'Picks a random available mode and starts immediately.', available: true }
    ];

    minigameCatalog.forEach((mg) => {
        const btn = document.createElement('button');
        btn.className = `cyber-card w-full p-2.5 rounded-xl text-left flex items-center justify-between gap-2 cursor-pointer ${mg.available ? '' : 'opacity-70'}`;
        btn.innerHTML = `
            <div>
                <div class="font-cyber text-xs font-bold text-white">${mg.name}</div>
                <div class="text-[11px] text-slate-300">${mg.desc}</div>
            </div>
            <span class="font-cyber text-[10px] ${mg.available ? 'text-amber-300 bg-amber-500/20 border-amber-400/40' : 'text-slate-400 bg-slate-800 border-slate-600'} px-2 py-0.5 rounded border shrink-0">${mg.tag}</span>
        `;
        btn.addEventListener('click', () => launchMinigame(mg.id));
        mgList.appendChild(btn);
    });
}

function renderSnowShopAndSkins() {
    const sbBal = document.getElementById('shop-sb-balance');
    const menuSb = document.getElementById('menu-snowball-count');
    const hudSb = document.getElementById('hud-snowballs');
    const shopBadge = document.getElementById('shop-menu-badge');
    const discordLink = document.getElementById('discord-invite-link');

    if (sbBal) sbBal.textContent = gameProgression.snowballs;
    if (menuSb) menuSb.textContent = gameProgression.snowballs;
    if (hudSb) hudSb.textContent = gameProgression.snowballs;
    if (shopBadge) shopBadge.textContent = `${gameProgression.snowballs} SB`;
    if (discordLink) discordLink.href = DISCORD_SERVER_TEMPLATE_URL;

    const snowThrowBtn = document.getElementById('buy-snowthrow-btn');
    if (snowThrowBtn) {
        if (gameProgression.snowThrowUnlockedForever) {
            snowThrowBtn.textContent = 'OWNED FOREVER';
            snowThrowBtn.className = 'px-3 py-2 rounded-xl bg-emerald-500/25 border border-emerald-400/50 text-emerald-300 font-cyber text-[10px] font-bold shrink-0';
        } else {
            snowThrowBtn.textContent = '1000 SB';
            snowThrowBtn.className = 'px-3 py-2 rounded-xl bg-sky-500 text-slate-950 font-cyber text-[10px] font-extrabold shrink-0 cursor-pointer';
        }
    }

    const shopSkinList = document.getElementById('snow-skin-shop-list');
    if (shopSkinList) {
        shopSkinList.innerHTML = '';
        EXOSUIT_SKINS.filter(s => s.shopSkin).forEach((sk) => {
            const owned = gameProgression.unlockedSkins.includes(sk.id);
            const row = document.createElement('div');
            row.className = 'cyber-card p-2 rounded-xl flex items-center justify-between gap-2';
            row.innerHTML = `
                <div class="flex items-center gap-2">
                    <span class="w-3.5 h-3.5 rounded-full border border-white/50" style="background:${sk.hex}"></span>
                    <div>
                        <div class="font-cyber text-xs font-bold text-white">${sk.name} ${sk.eventTag ? `<span class="text-[9px] text-orange-300">[${sk.eventTag}]</span>` : ''}</div>
                        <div class="text-[10px] text-slate-400">${owned ? 'Unlocked in Armory' : `${sk.sbCost} Snowballs`}</div>
                    </div>
                </div>
                <button class="px-2.5 py-1 rounded-lg font-cyber text-[10px] font-bold cursor-pointer ${owned ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40' : 'bg-sky-500 text-slate-950'}">
                    ${owned ? 'EQUIP' : `BUY ${sk.sbCost} SB`}
                </button>
            `;
            row.querySelector('button').addEventListener('click', () => {
                if (owned) {
                    applyExosuitSkin(sk);
                    showToast('SKIN EQUIPPED', `${sk.name} skin active!`);
                } else if (gameProgression.snowballs >= sk.sbCost) {
                    gameProgression.snowballs -= sk.sbCost;
                    gameProgression.unlockedSkins.push(sk.id);
                    applyExosuitSkin(sk);
                    saveProgressionState();
                    syncAllProgressionUI();
                    showToast('SKIN UNLOCKED', `${sk.name} added to your Armory!`);
                } else {
                    showToast('NOT ENOUGH SNOWBALLS', `Need ${sk.sbCost} Snowballs.`);
                }
            });
            shopSkinList.appendChild(row);
        });
    }

    const swatches = document.getElementById('skin-swatches');
    if (swatches) {
        swatches.innerHTML = '';
        EXOSUIT_SKINS.forEach((skin) => {
            const owned = gameProgression.unlockedSkins.includes(skin.id);
            const btn = document.createElement('button');
            btn.className = `cyber-card w-full p-2 rounded-xl flex items-center justify-between gap-1.5 cursor-pointer ${owned ? '' : 'opacity-65'}`;
            btn.innerHTML = `
                <div class="flex items-center gap-2">
                    <span class="w-4 h-4 rounded-full border border-white/50 shrink-0" style="background:${skin.hex}; box-shadow: 0 0 8px ${skin.hex};"></span>
                    <span class="font-cyber text-[11px] font-bold text-white tracking-wider">${skin.name}</span>
                </div>
                <span class="font-cyber text-[9px] ${owned ? 'text-emerald-300' : 'text-sky-300'}">${owned ? 'READY' : `${skin.sbCost}SB`}</span>
            `;
            btn.addEventListener('click', () => {
                if (!owned) {
                    showToast('LOCKED SKIN', `Unlock ${skin.name} in Snow Shop (${skin.sbCost} SB).`);
                    return;
                }
                applyExosuitSkin(skin);
                sfx.playPuzzleChime(1);
                fadeToAction('Wave', 0.15);
            });
            swatches.appendChild(btn);
        });
    }
}

function renderSquadAndLobbyUI() {
    const listEl = document.getElementById('squad-member-list');
    const badgeEl = document.getElementById('squad-count-badge');
    if (listEl) {
        listEl.innerHTML = '';
        gameProgression.squad.members.slice(0, 3).forEach((memberName, idx) => {
            const item = document.createElement('div');
            item.className = 'flex items-center justify-between bg-slate-950/75 px-2.5 py-1.5 rounded-lg border border-slate-800';
            item.innerHTML = `
                <span class="font-mono text-xs text-white">${idx === 0 ? '👑 ' : '• '}${memberName}</span>
                ${idx === 0
                    ? '<span class="text-[9px] font-cyber text-emerald-300">LEADER</span>'
                    : '<button class="kick-squad-btn text-[9px] font-cyber text-rose-300 cursor-pointer">REMOVE</button>'}
            `;
            const kickBtn = item.querySelector('.kick-squad-btn');
            if (kickBtn) {
                kickBtn.addEventListener('click', () => {
                    gameProgression.squad.members.splice(idx, 1);
                    saveProgressionState();
                    syncAllProgressionUI();
                    netClient.emitRoster();
                });
            }
            listEl.appendChild(item);
        });
    }
    if (badgeEl) {
        badgeEl.textContent = `${gameProgression.squad.members.length} / 3 MEMBERS`;
    }

    const pubBtn = document.getElementById('server-mode-public');
    const privBtn = document.getElementById('server-mode-private');
    const privGate = document.getElementById('private-server-gate');
    const invStatus = document.getElementById('creator-invite-status');

    if (pubBtn && privBtn && privGate) {
        const isPriv = gameProgression.serverMode === 'PRIVATE';
        pubBtn.className = !isPriv
            ? 'px-2.5 py-1 rounded-lg font-cyber text-[10px] font-bold bg-sky-500 text-slate-950 cursor-pointer'
            : 'px-2.5 py-1 rounded-lg font-cyber text-[10px] font-bold bg-slate-800 text-slate-300 cursor-pointer';
        privBtn.className = isPriv
            ? 'px-2.5 py-1 rounded-lg font-cyber text-[10px] font-bold bg-amber-400 text-slate-950 cursor-pointer'
            : 'px-2.5 py-1 rounded-lg font-cyber text-[10px] font-bold bg-slate-800 text-slate-300 cursor-pointer';
        privGate.classList.toggle('hidden', !isPriv);
    }
    if (invStatus) {
        invStatus.textContent = gameProgression.creatorOneTimeInvite
            ? `One-time invite: ${gameProgression.creatorOneTimeInvite} (1 use)`
            : 'One-time invite: NOT ISSUED';
    }
    renderServerBrowserUI();
}

function syncAccountAndEventUI() {
    const acc = gameProgression.account;
    const accBadge = document.getElementById('account-menu-badge');
    const dispView = document.getElementById('acc-display-name-view');
    const userView = document.getElementById('acc-username-view');
    const emailView = document.getElementById('acc-email-view');
    const verBadge = document.getElementById('acc-verified-badge');
    const sbView = document.getElementById('acc-sb-view');
    const skinsView = document.getElementById('acc-skins-view');

    if (accBadge) accBadge.textContent = acc.displayName || acc.username || 'GUEST';
    if (dispView) dispView.textContent = acc.displayName || 'Guest Operative';
    if (userView) userView.textContent = `@${acc.username || 'guest_01'}`;
    if (emailView) emailView.textContent = acc.email || 'not required (optional)';
    if (sbView) sbView.textContent = gameProgression.snowballs;
    if (skinsView) skinsView.textContent = `${gameProgression.unlockedSkins.length} skins`;

    if (verBadge) {
        if (acc.verified) {
            verBadge.textContent = 'EMAIL VERIFIED ✓';
            verBadge.className = 'px-2 py-0.5 rounded-full font-cyber text-[10px] bg-emerald-500/20 border border-emerald-400/50 text-emerald-300';
        } else {
            verBadge.textContent = 'NO EMAIL NEEDED';
            verBadge.className = 'px-2 py-0.5 rounded-full font-cyber text-[10px] bg-sky-500/20 border border-sky-400/50 text-sky-300';
        }
    }

    const season = getEffectiveSeasonalEvent();
    const pill = document.getElementById('event-status-pill');
    const seasonBadge = document.getElementById('active-season-badge');
    const calDetail = document.getElementById('calendar-event-detail');

    if (season === 'CHRISTMAS') {
        scene.background = new THREE.Color(0x071829);
        scene.fog = new THREE.FogExp2(0x071829, 0.0045);
        if (pill) {
            pill.textContent = '🎄 CHRISTMAS TIME (DEC 1 – JAN 1)';
            pill.className = 'px-2 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-400/60 text-emerald-200 text-[9px]';
        }
        if (seasonBadge) seasonBadge.textContent = 'CHRISTMAS ACTIVE';
        if (calDetail) calDetail.textContent = 'Christmas Time active (Dec 1 – Jan 1 yearly clock window).';
    } else if (season === 'HALLOWEEN') {
        scene.background = new THREE.Color(0x160924);
        scene.fog = new THREE.FogExp2(0x160924, 0.005);
        if (pill) {
            pill.textContent = '🎃 HALLOWEEN EVENT';
            pill.className = 'px-2 py-0.5 rounded-full bg-orange-500/25 border border-orange-400/60 text-orange-200 text-[9px]';
        }
        if (seasonBadge) seasonBadge.textContent = 'HALLOWEEN ACTIVE';
        if (calDetail) calDetail.textContent = 'Halloween Event active: Pumpkin Blast gun, skins, awards & achievements.';
    } else {
        scene.background = new THREE.Color(0x070d1c);
        scene.fog = new THREE.FogExp2(0x070d1c, 0.0048);
        if (pill) {
            pill.textContent = 'STANDARD SEASON';
            pill.className = 'px-2 py-0.5 rounded-full bg-slate-800/90 border border-slate-600/60 text-slate-300 text-[9px]';
        }
        if (seasonBadge) seasonBadge.textContent = 'STANDARD';
        if (calDetail) calDetail.textContent = 'Christmas Time runs Dec 1 – Jan 1 each year based on system date.';
    }
}

function syncAllProgressionUI() {
    syncAccountAndEventUI();
    renderSnowShopAndSkins();
    renderSquadAndLobbyUI();
    renderMinigamesCatalog();
}

function initMenuUI() {
    loadProgressionState();

    const rosterEl = document.getElementById('character-roster');
    CHARACTER_ROSTER.forEach((charObj, idx) => {
        const btn = document.createElement('button');
        btn.className = `char-select-btn cyber-card w-full p-2.5 rounded-xl text-left flex items-center justify-between cursor-pointer ${idx === 0 ? 'border-sky-400' : ''}`;
        const evTag = charObj.eventTag ? ` <span class="text-[9px] text-orange-300">[${charObj.eventTag}]</span>` : '';
        btn.innerHTML = `
            <div>
                <div class="font-cyber text-xs font-bold text-white tracking-wider">${charObj.code}${evTag}</div>
                <div class="text-[11px] text-slate-300">${charObj.role}</div>
            </div>
            <span class="char-badge font-cyber text-[10px] px-2 py-0.5 rounded ${idx === 0 ? 'bg-sky-400 text-slate-950 font-bold' : 'text-slate-300 border border-slate-600'}">
                ${idx === 0 ? 'ACTIVE' : 'SELECT'}
            </span>
        `;
        btn.addEventListener('click', () => {
            selectCharacter(charObj);
            sfx.playPuzzleChime(idx + 1);
            document.querySelectorAll('.char-select-btn').forEach(b => {
                const active = b === btn;
                b.classList.toggle('border-sky-400', active);
                const badge = b.querySelector('.char-badge');
                badge.textContent = active ? 'ACTIVE' : 'SELECT';
                badge.className = active
                    ? 'char-badge font-cyber text-[10px] px-2 py-0.5 rounded bg-sky-400 text-slate-950 font-bold'
                    : 'char-badge font-cyber text-[10px] px-2 py-0.5 rounded text-slate-300 border border-slate-600';
            });
        });
        rosterEl.appendChild(btn);
    });

    const sectorList = document.getElementById('sector-list');
    SECTORS.forEach((sec, idx) => {
        const btn = document.createElement('button');
        btn.className = 'cyber-card w-full p-3 rounded-xl text-left flex items-center justify-between cursor-pointer';
        btn.innerHTML = `
            <div class="pr-2">
                <div class="text-[10px] font-cyber text-sky-400 tracking-widest">${sec.tag}</div>
                <div class="font-bold text-sm text-white">${sec.name}</div>
                <div class="text-xs text-slate-300">${sec.desc}</div>
            </div>
            <span class="font-cyber text-xs text-sky-300 bg-sky-500/20 px-2.5 py-1 rounded border border-sky-400/40 shrink-0">LAUNCH</span>
        `;
        btn.addEventListener('click', () => deployToSector(idx));
        sectorList.appendChild(btn);
    });

    renderCustomMapsUI();
    syncAllProgressionUI();

    const panels = [
        'menu-home-panel',
        'menu-account-panel',
        'menu-snowshop-panel',
        'menu-sectors-panel',
        'menu-minigames-panel',
        'menu-builder-panel',
        'menu-armory-panel',
        'menu-multiplayer-panel',
        'menu-graphics-panel'
    ];
    const showPanel = (id) => {
        panels.forEach(p => document.getElementById(p).classList.toggle('hidden', p !== id));
    };

    document.getElementById('nav-play').addEventListener('click', () => deployToSector(0));
    document.getElementById('nav-account').addEventListener('click', () => showPanel('menu-account-panel'));
    document.getElementById('nav-snowshop').addEventListener('click', () => {
        syncAllProgressionUI();
        showPanel('menu-snowshop-panel');
    });
    document.getElementById('nav-freeroam').addEventListener('click', () => enterFreeMode());
    document.getElementById('nav-minigames').addEventListener('click', () => {
        renderMinigamesCatalog();
        showPanel('menu-minigames-panel');
    });
    document.getElementById('nav-sectors').addEventListener('click', () => {
        renderCustomMapsUI();
        showPanel('menu-sectors-panel');
    });
    document.getElementById('nav-builder').addEventListener('click', () => {
        renderCustomMapsUI();
        showPanel('menu-builder-panel');
    });
    document.getElementById('nav-armory').addEventListener('click', () => {
        renderSnowShopAndSkins();
        showPanel('menu-armory-panel');
    });
    document.getElementById('nav-multiplayer').addEventListener('click', () => {
        renderSquadAndLobbyUI();
        showPanel('menu-multiplayer-panel');
    });
    document.getElementById('nav-graphics').addEventListener('click', () => {
        syncAccountAndEventUI();
        showPanel('menu-graphics-panel');
    });
    document.querySelectorAll('.back-to-home').forEach(b => b.addEventListener('click', () => showPanel('menu-home-panel')));

    document.getElementById('acc-save-profile-btn').addEventListener('click', () => {
        const uname = (document.getElementById('acc-username-input').value || '').trim().replace(/^@+/, '');
        const dname = (document.getElementById('acc-display-input').value || '').trim();
        if (uname) gameProgression.account.username = uname;
        if (dname) gameProgression.account.displayName = dname;
        else if (uname && gameProgression.account.displayName === 'Guest Operative') gameProgression.account.displayName = uname;
        saveProgressionState();
        syncAllProgressionUI();
        const activeCall = gameProgression.account.displayName || gameProgression.account.username;
        document.getElementById('mp-name-input').value = activeCall;
        netClient.callsign = activeCall;
        netClient.emitRoster();
        showToast('ACCOUNT SAVED (NO EMAIL NEEDED)', `${activeCall} (@${gameProgression.account.username})`);
    });

    document.getElementById('acc-send-code-btn').addEventListener('click', () => {
        const email = (document.getElementById('acc-email-input').value || '').trim();
        const uname = (document.getElementById('acc-username-input').value || gameProgression.account.username || 'pilot_01').trim().replace(/^@+/, '');
        const dname = (document.getElementById('acc-display-input').value || uname).trim();
        if (!email || !email.includes('@')) {
            gameProgression.account.username = uname;
            gameProgression.account.displayName = dname;
            saveProgressionState();
            syncAllProgressionUI();
            document.getElementById('mp-name-input').value = dname;
            showToast('SAVED WITHOUT EMAIL', `Joined as ${dname} (@${uname}) — email is optional!`);
            return;
        }
        const code = String(Math.floor(100000 + Math.random() * 900000));
        gameProgression.account.pendingCode = code;
        gameProgression.account.pendingEmail = email;
        gameProgression.account.pendingUsername = uname;
        gameProgression.account.pendingDisplayName = dname;
        saveProgressionState();

        const banner = document.getElementById('acc-code-dispatch-banner');
        banner.classList.remove('hidden');
        banner.innerHTML = `Optional code for <strong>${email}</strong>: <span class="font-cyber text-emerald-300 tracking-widest">${code}</span>`;
        document.getElementById('acc-verify-code-input').value = code;
        showToast('VERIFICATION CODE SENT', `Code ${code} ready`);
    });

    document.getElementById('acc-verify-btn').addEventListener('click', () => {
        const entered = (document.getElementById('acc-verify-code-input').value || '').trim();
        const acc = gameProgression.account;
        if (!acc.pendingCode || entered !== acc.pendingCode) {
            showToast('CODE MISMATCH', 'Click SEND CODE or save profile directly with no email.');
            return;
        }
        acc.email = acc.pendingEmail;
        acc.username = acc.pendingUsername || acc.username;
        acc.displayName = acc.pendingDisplayName || acc.displayName;
        acc.verified = true;
        acc.pendingCode = '';
        saveProgressionState();
        syncAllProgressionUI();
        document.getElementById('mp-name-input').value = acc.displayName;
        showToast('ACCOUNT VERIFIED', `Welcome, ${acc.displayName} (@${acc.username})!`);
    });

    document.getElementById('acc-logout-btn').addEventListener('click', () => {
        gameProgression.account = {
            username: 'guest_01',
            displayName: 'Guest Operative',
            email: '',
            verified: false,
            pendingCode: '',
            pendingEmail: '',
            pendingUsername: '',
            pendingDisplayName: ''
        };
        saveProgressionState();
        syncAllProgressionUI();
        showToast('SIGNED OUT', 'Switched to Guest Operative (no email required).');
    });

    document.getElementById('redeem-code-btn').addEventListener('click', () => {
        const rawCode = (document.getElementById('discord-code-input').value || '').trim().toUpperCase();
        if (!rawCode) return;
        if (gameProgression.redeemedCodes.includes(rawCode)) {
            showToast('CODE ALREADY USED', 'Each code can only be redeemed once.');
            return;
        }
        const reward = VALID_DISCORD_CODES[rawCode] || 12;
        gameProgression.redeemedCodes.push(rawCode);
        awardSnowballs(reward, `Discord code ${rawCode}`);
        document.getElementById('discord-code-input').value = '';
    });

    document.getElementById('buy-snowthrow-btn').addEventListener('click', () => {
        if (gameProgression.snowThrowUnlockedForever) {
            launchMinigame('snowthrow');
            return;
        }
        if (gameProgression.snowballs < 1000) {
            showToast('NEED 1000 SNOWBALLS', `Current balance: ${gameProgression.snowballs} Snowballs.`);
            return;
        }
        gameProgression.snowballs -= 1000;
        gameProgression.snowThrowUnlockedForever = true;
        saveProgressionState();
        syncAllProgressionUI();
        showToast('SNOW THROW UNLOCKED FOREVER!', 'Available anytime in Gamemodes.');
    });

    document.getElementById('squad-add-member-btn').addEventListener('click', () => {
        if (gameProgression.squad.members.length >= 3) {
            showToast('SQUAD FULL (MAX 3)', 'Remove a squad member before inviting another.');
            return;
        }
        const inp = document.getElementById('squad-invite-name');
        const name = (inp.value || '').trim() || `SquadMate-0${gameProgression.squad.members.length + 1}`;
        gameProgression.squad.members.push(name);
        inp.value = '';
        saveProgressionState();
        renderSquadAndLobbyUI();
        netClient.emitRoster();
        showToast('SQUAD INVITE ACCEPTED', `${name} joined your squad (${gameProgression.squad.members.length}/3).`);
    });

    document.getElementById('server-mode-public').addEventListener('click', () => {
        gameProgression.serverMode = 'PUBLIC';
        saveProgressionState();
        renderSquadAndLobbyUI();
    });

    document.getElementById('server-mode-private').addEventListener('click', () => {
        gameProgression.serverMode = 'PRIVATE';
        saveProgressionState();
        renderSquadAndLobbyUI();
    });

    document.getElementById('issue-one-time-invite-btn').addEventListener('click', () => {
        const token = 'INV-' + Math.random().toString(36).substring(2, 7).toUpperCase();
        gameProgression.creatorOneTimeInvite = token;
        document.getElementById('mp-one-time-invite-input').value = token;
        saveProgressionState();
        renderSquadAndLobbyUI();
        showToast('ONE-TIME INVITE ISSUED', `Token ${token} works once with room code.`);
    });

    document.getElementById('event-sim-auto').addEventListener('click', () => {
        gameProgression.eventOverride = 'AUTO';
        syncAllProgressionUI();
        showToast('EVENT CLOCK: REAL TIME', 'Checking system calendar date.');
    });
    document.getElementById('event-sim-xmas').addEventListener('click', () => {
        gameProgression.eventOverride = 'CHRISTMAS';
        syncAllProgressionUI();
        showToast('CHRISTMAS TIME PREVIEW', 'Dec 1 – Jan 1 seasonal theme active.');
    });
    document.getElementById('event-sim-halloween').addEventListener('click', () => {
        gameProgression.eventOverride = 'HALLOWEEN';
        syncAllProgressionUI();
        showToast('HALLOWEEN EVENT ACTIVE', 'Pumpkin Blast & Halloween items unlocked!');
    });

    document.getElementById('open-live-builder-btn').addEventListener('click', () => enterMapBuilder());
    document.querySelectorAll('.btype-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            builderState.blockType = btn.getAttribute('data-btype');
            document.querySelectorAll('.btype-btn').forEach(b => {
                const active = b === btn;
                b.className = active
                    ? 'btype-btn px-2.5 py-1.5 rounded-lg font-cyber text-[10px] font-bold bg-sky-500 text-slate-950 cursor-pointer'
                    : 'btype-btn px-2.5 py-1.5 rounded-lg font-cyber text-[10px] font-bold bg-slate-800 text-slate-200 cursor-pointer';
            });
        });
    });

    const getBuilderCursorPos = () => {
        const fx = Math.sin(player.rotationY);
        const fz = Math.cos(player.rotationY);
        return {
            x: Math.round((player.position.x + fx * 3.2) * 2) / 2,
            y: Math.max(0.6, Math.round(builderState.elevation * 2) / 2),
            z: Math.round((player.position.z + fz * 3.2) * 2) / 2
        };
    };

    document.getElementById('builder-place-btn').addEventListener('click', () => {
        const pos = getBuilderCursorPos();
        const item = { type: builderState.blockType, x: pos.x, y: pos.y, z: pos.z };
        builderState.items.push(item);
        spawnBuilderBlock(item);
        refreshBuilderCount();
        sfx.playPuzzleChime(1);
    });

    document.getElementById('builder-remove-btn').addEventListener('click', () => {
        if (!builderState.items.length) return;
        builderState.items.pop();
        const snap = builderState.items.slice();
        const prevElev = builderState.elevation;
        enterMapBuilder(snap);
        builderState.elevation = prevElev;
    });

    document.getElementById('builder-elev-up').addEventListener('click', () => { builderState.elevation += 1.0; });
    document.getElementById('builder-elev-down').addEventListener('click', () => { builderState.elevation = Math.max(0.6, builderState.elevation - 1.0); });
    document.getElementById('builder-step-fwd').addEventListener('click', () => {
        player.position.x += Math.sin(player.rotationY) * 3.0;
        player.position.z += Math.cos(player.rotationY) * 3.0;
        player.group.position.copy(player.position);
    });

    document.getElementById('builder-save-btn').addEventListener('click', () => saveCurrentBuilderMap());

    const jsonModal = document.getElementById('builder-json-modal');
    const jsonArea = document.getElementById('builder-json-textarea');
    document.getElementById('builder-json-btn').addEventListener('click', () => {
        jsonArea.value = JSON.stringify(builderState.items, null, 2);
        jsonModal.classList.remove('hidden');
    });
    document.getElementById('builder-json-close').addEventListener('click', () => jsonModal.classList.add('hidden'));
    document.getElementById('builder-json-copy').addEventListener('click', () => {
        jsonArea.select();
        document.execCommand('copy');
        showToast('JSON COPIED', 'Blueprint copied to clipboard');
    });
    document.getElementById('builder-json-load').addEventListener('click', () => {
        try {
            const parsed = JSON.parse(jsonArea.value);
            if (Array.isArray(parsed)) {
                jsonModal.classList.add('hidden');
                enterMapBuilder(parsed);
                showToast('BLUEPRINT LOADED', `${parsed.length} blocks restored`);
            }
        } catch (_) {
            showToast('INVALID JSON', 'Check blueprint array syntax');
        }
    });

    document.getElementById('builder-playtest-btn').addEventListener('click', () => {
        activeWorldMode = 'CAMPAIGN';
        appMode = 'PLAYING';
        if (builderState.cursorMesh) builderState.cursorMesh.visible = false;
        document.getElementById('builder-hud').classList.add('hidden');
        document.getElementById('game-hud').classList.remove('hidden');
        document.getElementById('hud-sector-tag').textContent = 'PLAYTEST';
        document.getElementById('hud-sector-name').textContent = document.getElementById('builder-map-title').value || 'CUSTOM MAP';
        setObjective('TEST YOUR CUSTOM MAP • REACH GOAL OR COLLECT CORES');
        activeCheckpoint = { pos: new THREE.Vector3(0, 1.4, 2), label: 'TEST-1', sectorIdx: 0, objective: 'TEST CUSTOM MAP' };
        respawnAtCheckpoint(true);
    });

    document.getElementById('builder-exit-btn').addEventListener('click', () => returnToMainMenu());

    document.getElementById('board-game-close').addEventListener('click', () => returnToMainMenu());
    document.getElementById('board-game-action').addEventListener('click', () => {
        if (activeMinigameId === 'tictactoe') openBoardGameModal('tictactoe');
        else if (activeMinigameId === 'snakeladder') stepSnakeLadderDice();
    });
    document.getElementById('board-game-random').addEventListener('click', () => launchMinigame('random'));

    const close1997Btn = document.getElementById('arcade-1997-close');
    if (close1997Btn) {
        close1997Btn.addEventListener('click', () => {
            arcade1997.unmount();
            document.getElementById('arcade-1997-modal')?.classList.add('hidden');
        });
    }

    document.getElementById('mp-connect-btn').addEventListener('click', () => {
        const invInput = document.getElementById('mp-one-time-invite-input');
        const joined = netClient.joinServer(
            document.getElementById('mp-ws-url').value,
            document.getElementById('mp-room-input').value,
            document.getElementById('mp-name-input').value,
            invInput ? invInput.value : ''
        );
        if (invInput) invInput.value = '';
        if (joined && appMode === 'MENU') {
            enterFreeMode();
        }
    });
    document.getElementById('mp-disconnect-btn').addEventListener('click', () => netClient.disconnect(false));
    document.getElementById('mp-chat-send').addEventListener('click', () => {
        const inp = document.getElementById('mp-chat-input');
        netClient.sendChat(inp.value);
        inp.value = '';
    });

    document.getElementById('test-fork-lock-btn').addEventListener('click', () => integrityGuard.triggerSimulatedLock());
    document.getElementById('fork-dev-override-btn').addEventListener('click', () => integrityGuard.enableDevOverride());

    const trailBtn = document.getElementById('toggle-trail-btn');
    trailBtn.addEventListener('click', () => {
        trailEnabled = !trailEnabled;
        trailBtn.textContent = trailEnabled ? 'ENABLED' : 'DISABLED';
        trailBtn.className = trailEnabled
            ? 'px-3 py-1 rounded-lg font-cyber text-xs font-bold bg-sky-500 text-slate-950 cursor-pointer'
            : 'px-3 py-1 rounded-lg font-cyber text-xs font-bold bg-slate-700 text-slate-300 cursor-pointer';
    });

    document.querySelectorAll('.gfx-preset-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const mode = btn.getAttribute('data-gfx');
            const isHigh = mode === 'HIGH';
            renderer.shadowMap.enabled = isHigh;
            dirLight.castShadow = isHigh;
            dustMotes.visible = isHigh;
            document.getElementById('gfx-current-badge').textContent = isHigh ? 'CRISP HALO GLOW' : 'BATTERY SAVER';
            document.querySelectorAll('.gfx-preset-btn').forEach(b => {
                const active = b === btn;
                b.classList.toggle('border-sky-400', active);
                b.querySelector('span').textContent = active ? 'ACTIVE' : 'SELECT';
                b.querySelector('span').className = active ? 'text-xs font-cyber text-sky-400' : 'text-xs font-cyber text-slate-400';
            });
        });
    });

    const audioBtn = document.getElementById('toggle-audio-btn');
    audioBtn.addEventListener('click', () => {
        sfx.enabled = !sfx.enabled;
        audioBtn.textContent = sfx.enabled ? 'ENABLED' : 'MUTED';
        audioBtn.className = sfx.enabled
            ? 'px-3 py-1 rounded-lg font-cyber text-xs font-bold bg-emerald-400 text-slate-950 cursor-pointer'
            : 'px-3 py-1 rounded-lg font-cyber text-xs font-bold bg-slate-700 text-slate-300 cursor-pointer';
    });

    document.getElementById('btn-respawn').addEventListener('click', () => respawnAtCheckpoint(false));
    document.getElementById('btn-pause-menu').addEventListener('click', () => {
        appMode = 'PAUSED';
        document.getElementById('modal-tag').textContent = 'SYSTEM PAUSED';
        document.getElementById('modal-title').textContent = 'ROBORMER SUSPENDED';
        document.getElementById('modal-desc').textContent = 'Resume your infiltration or return to the holographic hangar to swap operatives.';
        document.getElementById('modal-stats').classList.add('hidden');
        document.getElementById('modal-resume-btn').classList.remove('hidden');
        document.getElementById('modal-overlay').classList.remove('hidden');
    });

    document.getElementById('modal-resume-btn').addEventListener('click', () => {
        appMode = 'PLAYING';
        document.getElementById('modal-overlay').classList.add('hidden');
    });

    document.getElementById('modal-restart-btn').addEventListener('click', () => {
        deployToSector(0);
    });

    document.getElementById('modal-menu-btn').addEventListener('click', () => {
        returnToMainMenu();
    });
}

// ==========================================
// 8. INPUT HANDLING (KEYBOARD, MOUSE & iOS TOUCH)
// ==========================================
const keys = {};
const joyState = { active: false, touchId: null, x: 0, y: 0 };
const camOrbit = { yaw: 0, pitch: 0.34, dragging: false, touchId: null, lastX: 0, lastY: 0 };

window.addEventListener('keydown', (e) => {
    if (integrityGuard.locked) return;
    const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;

    keys[e.code] = true;
    if (e.code === 'Escape') {
        if (appMode === 'PLAYING' && activeWorldMode !== 'BUILDER') document.getElementById('btn-pause-menu').click();
        else if (appMode === 'PAUSED') document.getElementById('modal-resume-btn').click();
    }
    if (appMode !== 'PLAYING') return;

    if (e.code === 'Space') {
        e.preventDefault();
        player.jumpBufferTimer = 0.16;
        player.jumpHeld = true;
    }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') triggerDash();
    if (e.code === 'KeyF' || e.code === 'KeyE') triggerPunchInteract();
    if (e.code === 'KeyC') triggerWaveEmote();
    if (e.code === 'KeyR') respawnAtCheckpoint(false);
});

window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
    if (e.code === 'Space') player.jumpHeld = false;
});

canvas.addEventListener('mousedown', (e) => {
    if (integrityGuard.locked) return;
    camOrbit.dragging = true;
    camOrbit.lastX = e.clientX;
    camOrbit.lastY = e.clientY;
});
window.addEventListener('mousemove', (e) => {
    if (!camOrbit.dragging) return;
    const dx = e.clientX - camOrbit.lastX;
    const dy = e.clientY - camOrbit.lastY;
    camOrbit.lastX = e.clientX;
    camOrbit.lastY = e.clientY;
    camOrbit.yaw -= dx * 0.0065;
    camOrbit.pitch = THREE.MathUtils.clamp(camOrbit.pitch + dy * 0.005, 0.08, 1.05);
});
window.addEventListener('mouseup', () => {
    camOrbit.dragging = false;
});

canvas.addEventListener('touchstart', (e) => {
    if (integrityGuard.locked || camOrbit.touchId !== null) return;
    const t = e.changedTouches[0];
    camOrbit.touchId = t.identifier;
    camOrbit.lastX = t.clientX;
    camOrbit.lastY = t.clientY;
}, { passive: true });

canvas.addEventListener('touchmove', (e) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === camOrbit.touchId) {
            const dx = t.clientX - camOrbit.lastX;
            const dy = t.clientY - camOrbit.lastY;
            camOrbit.lastX = t.clientX;
            camOrbit.lastY = t.clientY;
            camOrbit.yaw -= dx * 0.0075;
            camOrbit.pitch = THREE.MathUtils.clamp(camOrbit.pitch + dy * 0.006, 0.08, 1.05);
        }
    }
}, { passive: true });

canvas.addEventListener('touchend', (e) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === camOrbit.touchId) {
            camOrbit.touchId = null;
        }
    }
}, { passive: true });

const joyZone = document.getElementById('joystick-zone');
const joyKnob = document.getElementById('joystick-knob');

function updateJoystick(clientX, clientY) {
    const rect = joyZone.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
    }
    joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    joyState.x = dx / maxR;
    joyState.y = dy / maxR;
}

function resetJoystick() {
    joyState.active = false;
    joyState.touchId = null;
    joyState.x = 0;
    joyState.y = 0;
    joyKnob.style.transform = 'translate(0px, 0px)';
}

joyZone.addEventListener('touchstart', (e) => {
    if (integrityGuard.locked) return;
    e.preventDefault();
    e.stopPropagation();
    const t = e.changedTouches[0];
    joyState.active = true;
    joyState.touchId = t.identifier;
    updateJoystick(t.clientX, t.clientY);
}, { passive: false });

joyZone.addEventListener('touchmove', (e) => {
    if (integrityGuard.locked) return;
    e.preventDefault();
    e.stopPropagation();
    for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === joyState.touchId) {
            updateJoystick(t.clientX, t.clientY);
        }
    }
}, { passive: false });

joyZone.addEventListener('touchend', (e) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === joyState.touchId) {
            resetJoystick();
        }
    }
});
joyZone.addEventListener('touchcancel', resetJoystick);

function bindTouchBtn(el, fn, onRelease = null) {
    el.addEventListener('touchstart', (e) => {
        if (integrityGuard.locked) return;
        e.preventDefault();
        e.stopPropagation();
        el.classList.add('active-press');
        if (appMode === 'PLAYING') fn();
    }, { passive: false });
    el.addEventListener('touchend', () => {
        el.classList.remove('active-press');
        if (onRelease) onRelease();
    });
    el.addEventListener('click', () => {
        if (!integrityGuard.locked && appMode === 'PLAYING') fn();
    });
}

bindTouchBtn(
    document.getElementById('touch-jump'),
    () => { player.jumpBufferTimer = 0.16; player.jumpHeld = true; },
    () => { player.jumpHeld = false; }
);
bindTouchBtn(document.getElementById('touch-dash'), () => triggerDash());
bindTouchBtn(document.getElementById('touch-punch'), () => triggerPunchInteract());

// ==========================================
// 9. PLAYER ACTIONS, PUZZLES & PHYSICS
// ==========================================
function spawnBurstParticles(pos, colorHex, count = 12) {
    const geo = new THREE.SphereGeometry(0.11, 6, 6);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(pos);
        scene.add(mesh);
        particles.push({
            mesh,
            vel: new THREE.Vector3(
                (Math.random() - 0.5) * 8,
                Math.random() * 6 + 1,
                (Math.random() - 0.5) * 8
            ),
            life: 0.45 + Math.random() * 0.25
        });
    }
}

function triggerDash() {
    if (player.dashCooldown <= 0 && player.dashTimer <= 0) {
        player.dashTimer = 0.22;
        player.dashCooldown = currentChar.dashCd;
        player.emoteTimer = 0;
        sfx.playDash();
        spawnBurstParticles(player.position, currentSkin.accent, 12);
    }
}

function triggerWaveEmote() {
    if (player.grounded && Math.hypot(player.velocity.x, player.velocity.z) < 0.6) {
        player.emoteTimer = 1.5;
        fadeToAction('Wave', 0.15);
    }
}

function fireGunProjectile(origin, dir, fromPlayer = true, colorHex = 0x38bdf8, speed = 28, kind = 'bolt') {
    let mesh;
    if (kind === 'pumpkin') {
        const pGroup = new THREE.Group();
        const gourd = new THREE.Mesh(
            new THREE.SphereGeometry(0.36, 12, 12),
            new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.6 })
        );
        gourd.scale.set(1.15, 0.92, 1.1);
        pGroup.add(gourd);
        const topStem = new THREE.Mesh(
            new THREE.CylinderGeometry(0.06, 0.08, 0.2, 6),
            new THREE.MeshBasicMaterial({ color: 0x22c55e })
        );
        topStem.position.y = 0.36;
        pGroup.add(topStem);
        mesh = pGroup;
    } else if (kind === 'snowball') {
        mesh = new THREE.Mesh(
            new THREE.SphereGeometry(0.28, 12, 12),
            new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xbae6fd, emissiveIntensity: 0.4 })
        );
    } else {
        mesh = new THREE.Mesh(
            new THREE.SphereGeometry(0.24, 10, 10),
            new THREE.MeshBasicMaterial({ color: colorHex })
        );
    }

    mesh.position.copy(origin);
    scene.add(mesh);
    gunProjectiles.push({
        mesh,
        vel: dir.clone().normalize().multiplyScalar(speed),
        fromPlayer,
        kind,
        life: 2.3
    });
    sfx.tone(fromPlayer ? 760 : 320, fromPlayer ? 240 : 120, 0.11, fromPlayer ? 'triangle' : 'sawtooth', 0.1);
}

function triggerPunchInteract() {
    if (player.punchTimer > 0) return;
    player.punchTimer = 0.45;
    player.emoteTimer = 0;
    fadeToAction('Punch', 0.1);
    sfx.playPunch();

    if (activeWorldMode === 'MINIGAME' && (activeMinigameId === 'gunmode' || activeMinigameId === 'snowthrow' || activeMinigameId === 'pumpkinblast') && gunModeState.fireCooldown <= 0) {
        gunModeState.fireCooldown = 0.24;
        const aimDir = new THREE.Vector3(Math.sin(player.rotationY), 0.05, Math.cos(player.rotationY));
        const muzzle = player.position.clone().add(new THREE.Vector3(0, 1.35, 0)).addScaledVector(aimDir, 1.15);
        const kind = gunModeState.projectileType || 'bolt';
        const color = kind === 'pumpkin' ? 0xf97316 : (kind === 'snowball' ? 0xe0f2fe : currentSkin.accent);
        fireGunProjectile(muzzle, aimDir, true, color, 30, kind);
    }

    const reach = currentChar.punchReach;
    if (currentChar.id === 'colossus' || currentChar.id === 'warden') {
        spawnBurstParticles(player.position, currentSkin.accent, currentChar.id === 'warden' ? 20 : 14);
    }

    for (const ch of chickens) {
        if (!ch.caught && player.position.distanceTo(ch.group.position) < reach + 0.6) {
            ch.caught = true;
            ch.group.visible = false;
            minigameScore++;
            document.getElementById('hud-cores').textContent = minigameScore;
            sfx.playCorePickup();
            spawnBurstParticles(ch.group.position, 0xfef08a, 14);
            if (minigameScore >= minigameTarget) {
                showToast('ALL CHICKENS CAUGHT!', `Completed in ${missionTime.toFixed(1)}s!`);
                setTimeout(() => returnToMainMenu(), 2200);
            }
        }
    }

    for (const bot of brawlBots) {
        if (bot.respawnTimer <= 0 && player.position.distanceTo(bot.mesh.position) < reach + 0.8) {
            const away = new THREE.Vector3().subVectors(bot.mesh.position, player.position).setY(0).normalize();
            bot.vel.copy(away.multiplyScalar(19)).add(new THREE.Vector3(0, 7.5, 0));
            sfx.playJumpPad();
            spawnBurstParticles(bot.mesh.position, 0xf43f5e, 14);
        }
    }

    for (const sw of interactSwitches) {
        if (!sw.activated && player.position.distanceTo(sw.group.position) < reach) {
            sw.activated = true;
            sw.crystal.material.color.setHex(0x10b981);
            sw.crystal.material.emissive.setHex(0x059669);
            sw.halo.material.color.setHex(0x34d399);
            spawnBurstParticles(sw.crystal.getWorldPosition(new THREE.Vector3()), 0x34d399, 18);
            if (sw.onActivate) sw.onActivate();
        }
    }

    for (const puz of crystalPuzzles) {
        if (puz.solved) continue;
        for (const m of puz.monoliths) {
            if (player.position.distanceTo(m.group.position) < reach) {
                m.stateIdx = (m.stateIdx + 1) % m.palette.length;
                const entry = m.palette[m.stateIdx];
                m.gem.material.color.setHex(entry.color);
                m.gem.material.emissive.setHex(entry.emissive);
                sfx.playPuzzleChime(m.stateIdx);
                spawnBurstParticles(m.gem.getWorldPosition(new THREE.Vector3()), entry.color, 12);

                if (puz.monoliths.every(item => item.stateIdx === item.targetIdx)) {
                    puz.solved = true;
                    if (puz.onSolved) puz.onSolved();
                }
            }
        }
    }

    const forward = new THREE.Vector3(Math.sin(player.rotationY), 0, Math.cos(player.rotationY));
    for (const item of pushCubes) {
        if (item.docked) continue;
        if (player.position.distanceTo(item.cube.position) < reach + 0.7) {
            item.cube.position.addScaledVector(forward, 2.2);
            sfx.playPuzzleChime(0);
            spawnBurstParticles(item.cube.position, 0x38bdf8, 10);
        }
    }
}

function updatePlayerMovement(dt) {
    if (player.coyoteTimer > 0) player.coyoteTimer -= dt;
    if (player.jumpBufferTimer > 0) player.jumpBufferTimer -= dt;
    if (player.dashTimer > 0) player.dashTimer -= dt;
    if (player.dashCooldown > 0) player.dashCooldown -= dt;
    if (player.punchTimer > 0) player.punchTimer -= dt;
    if (player.emoteTimer > 0) player.emoteTimer -= dt;
    if (player.invulnTimer > 0) player.invulnTimer -= dt;

    let inX = 0;
    let inZ = 0;
    if (keys['KeyW'] || keys['ArrowUp']) inZ -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) inZ += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) inX -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) inX += 1;

    if (Math.hypot(joyState.x, joyState.y) > 0.14) {
        inX = joyState.x;
        inZ = joyState.y;
    }

    const inputLen = Math.hypot(inX, inZ);
    if (inputLen > 1) {
        inX /= inputLen;
        inZ /= inputLen;
    }

    const camForward = new THREE.Vector3(-Math.sin(camOrbit.yaw), 0, -Math.cos(camOrbit.yaw));
    const camRight = new THREE.Vector3(Math.cos(camOrbit.yaw), 0, -Math.sin(camOrbit.yaw));
    const moveDir = new THREE.Vector3()
        .addScaledVector(camForward, -inZ)
        .addScaledVector(camRight, inX);

    const moveMag = Math.min(1, moveDir.length());
    if (moveMag > 0.01) {
        moveDir.normalize();
        const targetRot = Math.atan2(moveDir.x, moveDir.z);
        let diff = targetRot - player.rotationY;
        while (diff < -Math.PI) diff += Math.PI * 2;
        while (diff > Math.PI) diff -= Math.PI * 2;
        player.rotationY += diff * Math.min(1, dt * 15);
    }

    const baseSpeed = 10.6 * currentChar.speedMult;
    if (player.dashTimer > 0) {
        const dashDir = new THREE.Vector3(Math.sin(player.rotationY), 0, Math.cos(player.rotationY));
        player.velocity.x = dashDir.x * 23.0;
        player.velocity.z = dashDir.z * 23.0;
        player.velocity.y = 0;
    } else {
        const accel = player.grounded ? 15.0 : 8.5;
        player.velocity.x = THREE.MathUtils.lerp(player.velocity.x, moveDir.x * moveMag * baseSpeed, Math.min(1, dt * accel));
        player.velocity.z = THREE.MathUtils.lerp(player.velocity.z, moveDir.z * moveMag * baseSpeed, Math.min(1, dt * accel));
    }

    if (player.jumpBufferTimer > 0) {
        if (player.coyoteTimer > 0) {
            player.velocity.y = 14.4 * currentChar.jumpMult;
            player.grounded = false;
            player.coyoteTimer = 0;
            player.jumpBufferTimer = 0;
            player.jumpsRemaining = (currentChar.maxJumps || 2) - 1;
            player.emoteTimer = 0;
            fadeToAction('Jump', 0.1);
            sfx.playJump(false);
            spawnBurstParticles(player.position, 0x38bdf8, 8);
        } else if (player.jumpsRemaining > 0) {
            player.velocity.y = 13.4 * currentChar.jumpMult;
            player.jumpsRemaining--;
            player.jumpBufferTimer = 0;
            fadeToAction('Jump', 0.1);
            sfx.playJump(true);
            spawnBurstParticles(player.position, currentSkin.accent, 10);
        }
    }

    if (player.dashTimer <= 0) {
        const isGliding = !player.grounded && player.velocity.y < 0 && player.jumpHeld && (currentChar.id === 'spectre' || currentChar.id === 'reaperbot');
        const grav = isGliding ? currentChar.glideGravity : 34.0;
        player.velocity.y -= grav * dt;
    }

    const prevY = player.position.y;
    player.position.addScaledVector(player.velocity, dt);
    player.grounded = false;

    for (const p of platforms) {
        if (!p.active) continue;
        const halfW = p.w / 2 + player.radius * 0.72;
        const halfD = p.d / 2 + player.radius * 0.72;

        if (Math.abs(player.position.x - p.x) <= halfW && Math.abs(player.position.z - p.z) <= halfD) {
            if (player.velocity.y <= 0 && prevY >= p.y - 0.3 && player.position.y <= p.y + 0.08) {
                player.position.y = p.y;
                player.velocity.y = 0;
                player.grounded = true;
                player.coyoteTimer = 0.13;
                player.jumpsRemaining = currentChar.maxJumps || 2;
                player.position.x += p.dx;
                player.position.z += p.dz;
            }
        }
    }

    for (const g of barriers) {
        if (g.open) continue;
        const halfW = g.w / 2 + player.radius;
        const halfD = g.d / 2 + player.radius;
        if (
            player.position.y < g.y + g.h &&
            player.position.y + 1.8 > g.y &&
            Math.abs(player.position.x - g.x) < halfW &&
            Math.abs(player.position.z - g.z) < halfD
        ) {
            player.position.z = g.z + (player.position.z >= g.z ? halfD : -halfD);
        }
    }

    for (const jp of jumpPads) {
        const horiz = Math.hypot(player.position.x - jp.x, player.position.z - jp.z);
        if (horiz < jp.radius && Math.abs(player.position.y - jp.y) < 1.1) {
            player.velocity.y = jp.boostY;
            player.grounded = false;
            player.coyoteTimer = 0;
            player.jumpsRemaining = 1;
            fadeToAction('Jump', 0.1);
            sfx.playJumpPad();
            spawnBurstParticles(new THREE.Vector3(jp.x, jp.y + 0.3, jp.z), 0x38bdf8, 16);
        }
    }

    for (const plate of pressurePlates) {
        if (plate.locked) continue;
        const horiz = Math.hypot(player.position.x - plate.x, player.position.z - plate.z);
        if (horiz < 1.45 && Math.abs(player.position.y - plate.y) < 0.8) {
            plate.onStep();
        }
    }

    for (const item of pushCubes) {
        if (item.docked) continue;
        const dx = item.cube.position.x - player.position.x;
        const dz = item.cube.position.z - player.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 1.35 && Math.abs(player.position.y - (item.cube.position.y - 0.8)) < 1.3) {
            const nx = dx / Math.max(0.01, dist);
            const nz = dz / Math.max(0.01, dist);
            item.cube.position.x += nx * dt * 6.5;
            item.cube.position.z += nz * dt * 6.5;
        }
        item.cube.position.x = THREE.MathUtils.clamp(item.cube.position.x, -9.5, 9.5);
        item.cube.position.z = THREE.MathUtils.clamp(item.cube.position.z, -416, -392);

        if (Math.hypot(item.cube.position.x - item.socketPos.x, item.cube.position.z - item.socketPos.z) < 1.3) {
            item.docked = true;
            item.cube.position.set(item.socketPos.x, item.socketPos.y + 0.78, item.socketPos.z);
            item.cube.material.color.setHex(0x10b981);
            item.cube.material.emissive.setHex(0x059669);
            item.socketRing.material.color.setHex(0x10b981);
            spawnBurstParticles(item.cube.position, 0x34d399, 16);
            if (item.onDock) item.onDock();
        }
    }

    for (const cp of checkpoints) {
        if (!cp.triggered && player.position.distanceTo(cp.pos) < 2.4) {
            cp.triggered = true;
            cp.ring.material.color.setHex(0x10b981);
            activeCheckpoint = {
                pos: cp.pos.clone(),
                label: cp.label,
                sectorIdx: cp.sectorIdx,
                objective: cp.nextObjective
            };
            document.getElementById('hud-cp').textContent = cp.label;
            updateSectorHUD(cp.sectorIdx);
            setObjective(cp.nextObjective);
            sfx.playPuzzleChime(2);
            showToast(`CHECKPOINT ${cp.label} REACHED`, SECTORS[cp.sectorIdx].name);
        }
    }

    for (const c of energyCores) {
        if (!c.collected && player.position.distanceTo(c.group.position) < 1.55) {
            c.collected = true;
            c.group.visible = false;
            collectedCores++;
            document.getElementById('hud-cores').textContent = collectedCores;
            sfx.playCorePickup();
            spawnBurstParticles(c.group.position, 0xfbbf24, 14);
        }
    }

    if (player.invulnTimer <= 0) {
        for (const h of laserHazards) {
            const beamPos = h.group.position;
            if (
                Math.abs(player.position.y + 0.9 - beamPos.y) < 0.9 &&
                Math.abs(player.position.z - beamPos.z) < 0.55 &&
                Math.abs(player.position.x - beamPos.x) < h.length / 2
            ) {
                respawnAtCheckpoint(false);
                return;
            }
        }
    }

    if (player.position.y < -14) {
        respawnAtCheckpoint(false);
        return;
    }

    if (ascensionPortal && player.position.distanceTo(ascensionPortal.group.position) < 2.6) {
        if (ascensionPortal.onWarp) {
            ascensionPortal.onWarp();
            return;
        }
        if (ascensionPortal.unlocked) {
            appMode = 'VICTORY';
            sfx.playCorePickup();
            fadeToAction('Dance', 0.15);
            awardSnowballs(12, 'Campaign Sector 01–07 Completed!');
            document.getElementById('modal-tag').textContent = 'CAMPAIGN COMPLETE';
            document.getElementById('modal-title').textContent = 'ROBORMER ASCENDED';
            document.getElementById('modal-desc').textContent = 'All 7 sectors infiltrated and Citadel Apex stabilized (+12 Snowballs awarded!).';
            document.getElementById('stat-cores').textContent = `${collectedCores} / ${energyCores.length}`;
            document.getElementById('stat-time').textContent = formatTime(missionTime);
            document.getElementById('modal-stats').classList.remove('hidden');
            document.getElementById('modal-stats').classList.add('grid');
            document.getElementById('modal-resume-btn').classList.add('hidden');
            document.getElementById('modal-overlay').classList.remove('hidden');
        } else {
            showToast('PORTAL LOCKED', 'Activate both Citadel Summit Pylons first!');
        }
    }

    const horizSpeed = Math.hypot(player.velocity.x, player.velocity.z);
    if (player.punchTimer <= 0 && player.emoteTimer <= 0) {
        if (!player.grounded) {
            fadeToAction('Jump', 0.14);
        } else if (horizSpeed > 6.0) {
            fadeToAction('Running', 0.14);
        } else if (horizSpeed > 0.65) {
            fadeToAction('Walking', 0.14);
        } else {
            fadeToAction('Idle', 0.2);
        }
    }

    if (trailEnabled && horizSpeed > 5.0 && Math.random() < 0.35) {
        spawnBurstParticles(player.position.clone().add(new THREE.Vector3(0, 0.2, 0)), currentSkin.accent, 1);
    }

    player.group.position.copy(player.position);
    player.group.rotation.y = player.rotationY;

    netClient.broadcastPlayerState({
        charId: currentChar.id,
        accent: currentSkin.accent,
        pos: { x: player.position.x, y: player.position.y, z: player.position.z },
        rotY: player.rotationY,
        anim: player.activeName
    });
}

function updateWorldSystems(dt, elapsed) {
    for (const mp of movingPlatforms) {
        mp.phase += dt * mp.speed;
        const t = (Math.sin(mp.phase) + 1) * 0.5;
        const nx = THREE.MathUtils.lerp(mp.start.x, mp.end.x, t);
        const ny = THREE.MathUtils.lerp(mp.start.y, mp.end.y, t);
        const nz = THREE.MathUtils.lerp(mp.start.z, mp.end.z, t);

        mp.plat.dx = nx - mp.plat.x;
        mp.plat.dy = ny - mp.plat.y;
        mp.plat.dz = nz - mp.plat.z;

        mp.plat.x = nx;
        mp.plat.y = ny;
        mp.plat.z = nz;
        mp.plat.mesh.position.set(nx, ny - mp.plat.h / 2, nz);
        mp.plat.trim.position.set(nx, ny - 0.12, nz);
    }

    for (const g of barriers) {
        const targetY = g.open ? g.y - g.h - 0.5 : g.y + g.h / 2;
        g.group.position.y = THREE.MathUtils.lerp(g.group.position.y, targetY, Math.min(1, dt * 6));
    }

    for (const sw of interactSwitches) {
        sw.crystal.rotation.y += dt * 2.2;
        sw.crystal.position.y = 1.45 + Math.sin(elapsed * 3.2) * 0.12;
    }

    for (const puz of crystalPuzzles) {
        for (const m of puz.monoliths) {
            m.gem.rotation.y += dt * 1.8;
        }
    }

    for (const jp of jumpPads) {
        jp.ring.scale.setScalar(1 + Math.sin(elapsed * 6) * 0.08);
    }

    for (const h of laserHazards) {
        const offset = Math.sin(elapsed * h.speed + h.phase) * h.range;
        if (h.axis === 'z') h.group.position.z = h.origin.z + offset;
        else h.group.position.x = h.origin.x + offset;
    }

    for (const c of energyCores) {
        if (c.collected) continue;
        c.core.rotation.y += dt * 2.6;
        c.ring.rotation.x += dt * 1.9;
        c.ring.rotation.y -= dt * 1.4;
        c.group.position.y = c.baseY + Math.sin(elapsed * 3.4 + c.group.position.z) * 0.18;
    }

    if (ascensionPortal) {
        ascensionPortal.torus.rotation.z += dt * 1.4;
    }

    if (activeWorldMode === 'BUILDER' && builderState.cursorMesh) {
        ensureBuilderCursor();
        builderState.cursorMesh.position.set(
            Math.round((player.position.x + Math.sin(player.rotationY) * 3.2) * 2) / 2,
            Math.max(0.6, Math.round(builderState.elevation * 2) / 2),
            Math.round((player.position.z + Math.cos(player.rotationY) * 3.2) * 2) / 2
        );
    }

    if (activeWorldMode === 'MINIGAME') {
        if (activeMinigameId === 'race') {
            for (const g of raceGates) {
                g.ring.rotation.z += dt * 2.0;
                if (!g.passed && player.position.distanceTo(g.pos) < 3.0) {
                    g.passed = true;
                    g.ring.material.color.setHex(0x10b981);
                    raceStep++;
                    document.getElementById('hud-cores').textContent = raceStep;
                    sfx.playCorePickup();
                    if (raceStep >= raceGates.length) {
                        showToast('SKY SPRINT FINISHED!', `Time: ${missionTime.toFixed(2)}s`);
                        setTimeout(() => returnToMainMenu(), 2200);
                    }
                }
            }
        } else if (activeMinigameId === 'chickens') {
            minigameTimer -= dt;
            for (const ch of chickens) {
                if (ch.caught) continue;
                ch.turnTimer -= dt;
                if (ch.turnTimer <= 0) {
                    ch.turnTimer = 0.8 + Math.random() * 1.2;
                    ch.vel.set((Math.random() - 0.5) * 11, 0, (Math.random() - 0.5) * 11);
                }
                ch.group.position.addScaledVector(ch.vel, dt);
                ch.group.position.y = 0.6 + Math.abs(Math.sin(elapsed * 14 + ch.group.position.x)) * 0.25;
                if (Math.abs(ch.group.position.x) > 19) ch.vel.x *= -1;
                if (Math.abs(ch.group.position.z) > 19) ch.vel.z *= -1;
                ch.group.rotation.y = Math.atan2(ch.vel.x, ch.vel.z);
            }
            if (minigameTimer <= 0 && minigameScore < minigameTarget) {
                showToast('TIME EXPIRED', `Caught ${minigameScore}/${minigameTarget} chickens!`);
                setTimeout(() => returnToMainMenu(), 2000);
            }
        } else if (activeMinigameId === 'brawl') {
            for (const bot of brawlBots) {
                if (bot.respawnTimer > 0) {
                    bot.respawnTimer -= dt;
                    if (bot.respawnTimer <= 0) {
                        bot.mesh.visible = true;
                        bot.mesh.position.set((Math.random() - 0.5) * 10, 1.9, (Math.random() - 0.5) * 10);
                        bot.vel.set(0, 0, 0);
                    }
                    continue;
                }
                const toPlayer = new THREE.Vector3().subVectors(player.position, bot.mesh.position).setY(0).normalize();
                bot.vel.x = THREE.MathUtils.lerp(bot.vel.x, toPlayer.x * 4.6, dt * 3);
                bot.vel.z = THREE.MathUtils.lerp(bot.vel.z, toPlayer.z * 4.6, dt * 3);
                bot.vel.y -= 24 * dt;
                bot.mesh.position.addScaledVector(bot.vel, dt);

                if (Math.abs(bot.mesh.position.x) <= 13 && Math.abs(bot.mesh.position.z) <= 13 && bot.mesh.position.y <= 1.9) {
                    bot.mesh.position.y = 1.9;
                    bot.vel.y = 0;
                }

                if (bot.mesh.position.y < -6) {
                    bot.mesh.visible = false;
                    bot.respawnTimer = 2.2;
                    minigameScore++;
                    document.getElementById('hud-cores').textContent = minigameScore;
                    sfx.playCorePickup();
                    if (minigameScore >= minigameTarget) {
                        showToast('VOID BRAWL CHAMPION!', '5 Ring Knockouts!');
                        setTimeout(() => returnToMainMenu(), 2200);
                    }
                }
            }
        } else if (activeMinigameId === 'gunmode' || activeMinigameId === 'snowthrow' || activeMinigameId === 'pumpkinblast') {
            if (gunModeState.fireCooldown > 0) gunModeState.fireCooldown -= dt;
            gunModeState.blocking = Boolean(keys['KeyB'] || keys['KeyQ']);

            for (const bot of brawlBots) {
                if (bot.respawnTimer > 0) {
                    bot.respawnTimer -= dt;
                    if (bot.respawnTimer <= 0) {
                        bot.hp = bot.isSnowThrower ? 999 : 60;
                        bot.mesh.visible = true;
                        bot.mesh.position.set((Math.random() - 0.5) * 20, 1.0, -6 + (Math.random() - 0.5) * 14);
                    }
                    continue;
                }
                const toPlayer = new THREE.Vector3().subVectors(player.position, bot.mesh.position).setY(0);
                const dist = Math.max(0.1, toPlayer.length());
                toPlayer.normalize();
                const strafe = new THREE.Vector3(-toPlayer.z, 0, toPlayer.x).multiplyScalar(Math.sin(elapsed * 1.8 + bot.shootTimer) * 4.5);
                const desiredVel = toPlayer.clone().multiplyScalar(dist > 11 ? 4.2 : -2.2).add(strafe);
                bot.mesh.position.addScaledVector(desiredVel, dt);
                bot.mesh.position.x = THREE.MathUtils.clamp(bot.mesh.position.x, -20, 20);
                bot.mesh.position.z = THREE.MathUtils.clamp(bot.mesh.position.z, -20, 20);
                bot.mesh.rotation.y = Math.atan2(toPlayer.x, toPlayer.z);

                bot.shootTimer -= dt;
                if (bot.shootTimer <= 0) {
                    bot.shootTimer = (activeMinigameId === 'snowthrow' ? 1.35 : 1.75) + Math.random() * 0.9;
                    const origin = bot.mesh.position.clone().add(new THREE.Vector3(0, 1.1, 0));
                    const pKind = activeMinigameId === 'snowthrow' ? 'snowball' : (activeMinigameId === 'pumpkinblast' ? 'pumpkin' : 'bolt');
                    const pColor = pKind === 'snowball' ? 0xf8fafc : (pKind === 'pumpkin' ? 0xf97316 : 0xf43f5e);
                    fireGunProjectile(origin, toPlayer, false, pColor, 20, pKind);
                }
            }
        }
    }

    for (let i = gunProjectiles.length - 1; i >= 0; i--) {
        const proj = gunProjectiles[i];
        proj.life -= dt;
        proj.mesh.position.addScaledVector(proj.vel, dt);
        if (proj.kind === 'pumpkin') {
            proj.mesh.rotation.x += dt * 8;
            proj.mesh.rotation.y += dt * 6;
        }
        let remove = proj.life <= 0;

        if (!remove && proj.fromPlayer) {
            for (const bot of brawlBots) {
                if (bot.respawnTimer <= 0 && proj.mesh.position.distanceTo(bot.mesh.position.clone().add(new THREE.Vector3(0, 0.9, 0))) < 1.25) {
                    remove = true;
                    spawnBurstParticles(proj.mesh.position, proj.kind === 'pumpkin' ? 0xf97316 : 0x38bdf8, 10);
                    if (activeMinigameId === 'snowthrow' || activeMinigameId === 'pumpkinblast') {
                        gunModeState.kills++;
                        document.getElementById('hud-cores').textContent = gunModeState.kills;
                        sfx.playCorePickup();
                    } else {
                        bot.hp = (bot.hp || 60) - 30;
                        if (bot.hp <= 0) {
                            bot.mesh.visible = false;
                            bot.respawnTimer = 2.5;
                            gunModeState.kills++;
                            document.getElementById('hud-cores').textContent = gunModeState.kills;
                            sfx.playCorePickup();
                            if (activeMinigameId === 'gunmode' && gunModeState.kills >= minigameTarget) {
                                showToast('GUN MODE VICTORY!', '10 Arena Eliminations!');
                                setTimeout(() => returnToMainMenu(), 2200);
                            }
                        }
                    }
                    break;
                }
            }
        } else if (!remove && !proj.fromPlayer) {
            if (proj.mesh.position.distanceTo(player.position.clone().add(new THREE.Vector3(0, 1.0, 0))) < 1.05) {
                remove = true;
                if (activeMinigameId === 'snowthrow') {
                    spawnBurstParticles(player.position, 0xe0f2fe, 10);
                    sfx.playJump(false);
                } else if (gunModeState.blocking || player.dashTimer > 0) {
                    spawnBurstParticles(player.position, 0x38bdf8, 8);
                    sfx.playPuzzleChime(2);
                } else {
                    gunModeState.hp = Math.max(0, gunModeState.hp - 15);
                    spawnBurstParticles(player.position, 0xf43f5e, 10);
                    sfx.playDamage();
                    if (gunModeState.hp <= 0) {
                        gunModeState.hp = gunModeState.maxHp;
                        respawnAtCheckpoint(false);
                    }
                }
            }
        }

        if (remove) {
            scene.remove(proj.mesh);
            gunProjectiles.splice(i, 1);
        }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life -= dt;
        pt.vel.y -= 16 * dt;
        pt.mesh.position.addScaledVector(pt.vel, dt);
        pt.mesh.scale.setScalar(Math.max(0.01, pt.life * 1.6));
        if (pt.life <= 0) {
            scene.remove(pt.mesh);
            particles.splice(i, 1);
        }
    }

    netClient.updateSimulatedPeers(dt, elapsed);
    const activePeerIds = new Set();
    netClient.remotePeers.forEach((peer, id) => {
        activePeerIds.add(id);
        let mesh = remotePeerMeshes.get(id);
        if (!mesh) {
            mesh = new THREE.Group();
            const body = new THREE.Mesh(
                new THREE.BoxGeometry(0.85, 1.5, 0.55),
                new THREE.MeshStandardMaterial({ color: peer.accent || 0xf43f5e, emissive: peer.accent || 0xe11d48, emissiveIntensity: 0.45 })
            );
            body.position.y = 1.0;
            mesh.add(body);
            attachGlowHalo(mesh, peer.accent || 0xf43f5e, 2.6, 1.2);
            scene.add(mesh);
            remotePeerMeshes.set(id, mesh);
        }
        mesh.visible = (appMode === 'PLAYING');
        mesh.position.lerp(new THREE.Vector3(peer.pos.x, peer.pos.y, peer.pos.z), Math.min(1, dt * 12));
        mesh.rotation.y = peer.rotY || 0;
    });

    remotePeerMeshes.forEach((mesh, id) => {
        if (!activePeerIds.has(id)) {
            scene.remove(mesh);
            remotePeerMeshes.delete(id);
        }
    });
}

function animateProceduralRig(elapsed) {
    if (player.mixer || !player.rigParts) return;
    const p = player.rigParts;
    const speed = Math.hypot(player.velocity.x, player.velocity.z);
    const stride = speed > 0.6 ? Math.sin(elapsed * 12) * 0.65 : 0;

    if (p.leftLeg && p.rightLeg) {
        p.leftLeg.rotation.x = stride;
        p.rightLeg.rotation.x = -stride;
    }
    if (p.leftArm && p.rightArm) {
        p.leftArm.rotation.x = -stride * 0.8;
        p.rightArm.rotation.x = player.punchTimer > 0 ? -1.45 : stride * 0.8;
    }
    if (p.type === 'spectre') {
        const flap = Math.sin(elapsed * (player.grounded ? 4.0 : 12.0)) * 0.35;
        p.leftWingPivot.rotation.y = flap;
        p.rightWingPivot.rotation.y = -flap;
        p.halo.rotation.z += 0.03;
    } else if (p.type === 'drift') {
        p.board.position.y = 0.22 + Math.sin(elapsed * 7.5) * 0.05;
    } else if (p.type === 'warden') {
        p.crown.rotation.z += 0.025;
    }
}

function formatTime(sec) {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, '0')}:${rem.toFixed(1).padStart(4, '0')}`;
}

// ==========================================
// 10. MAIN ANIMATION LOOP & BOOTSTRAP
// ==========================================
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    const elapsed = clock.elapsedTime;

    if (player.mixer) player.mixer.update(dt);
    animateProceduralRig(elapsed);

    if (!integrityGuard.locked) {
        if (appMode === 'MENU') {
            player.rotationY += dt * 0.55;
            player.group.position.set(0, 0.96 + Math.sin(elapsed * 2.2) * 0.05, 0);
            player.group.rotation.y = player.rotationY;

            const camAngle = elapsed * 0.18;
            camera.position.set(Math.sin(camAngle) * 6.8, 3.1, Math.cos(camAngle) * 6.8);
            camera.lookAt(0, 1.85, 0);
            accentLight.position.set(0, 3.4, 2.2);
        } else if (appMode === 'PLAYING') {
            missionTime += dt;
            document.getElementById('hud-timer').textContent = formatTime(missionTime);

            updateWorldSystems(dt, elapsed);
            updatePlayerMovement(dt);

            const camDist = 9.4;
            const targetPos = player.position.clone().add(new THREE.Vector3(0, 1.65, 0));
            const desiredCam = new THREE.Vector3(
                targetPos.x + Math.sin(camOrbit.yaw) * Math.cos(camOrbit.pitch) * camDist,
                targetPos.y + Math.sin(camOrbit.pitch) * camDist,
                targetPos.z + Math.cos(camOrbit.yaw) * Math.cos(camOrbit.pitch) * camDist
            );
            camera.position.lerp(desiredCam, Math.min(1, dt * 10));
            camera.lookAt(targetPos);

            dirLight.position.set(player.position.x + 28, player.position.y + 55, player.position.z + 28);
            dirLight.target.position.copy(player.position);
            dirLight.target.updateMatrixWorld();
            accentLight.position.set(player.position.x, player.position.y + 2.6, player.position.z);
        }
    }

    renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

window.addEventListener('beforeunload', () => {
    netClient.disconnect(true);
});

function bootRobormer() {
    integrityGuard.evaluate();
    buildHandcraftedCampaign();
    initMenuUI();
    selectCharacter(CHARACTER_ROSTER[0]);
    animate();
}

bootRobormer();
