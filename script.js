document.addEventListener('DOMContentLoaded', () => {

    // =========================================================
    // VAULT DOOR TRANSITION ENGINE
    // One-time cinematic reveal per sector (4.3s total)
    // =========================================================

    const unlockedSectors = new Set(); // Start empty so Sector 01 triggers animation on first load

    const SECTOR_VAULT_IMAGES = {
        deck:        'assets/scentia_pitch_deck_bg_1777634198744.png',
        hero:        'assets/scentia_bg_hero_vault_1777380230684.png',
        problem:     'assets/scentia_bg_problem_vault_1777380245033.png',
        solution:    'assets/scentia_bg_solution_vault_1777380264559.png',
        science:     'assets/scentia_bg_science_vault_1777380284393.png',
        composition: 'assets/scentia_bg_composition_vault_1777380298854.png',
    };

    const SECTOR_LABELS = {
        deck:        'SECTOR 00 // THE DECK — UNLOCKED',
        hero:        'SECTOR 01 // GENESIS — UNLOCKED',
        problem:     'SECTOR 02 // THE VOID — UNLOCKED',
        solution:    'SECTOR 03 // THE LOOP — UNLOCKED',
        science:     'SECTOR 04 // THE SYNC — UNLOCKED',
        composition: 'SECTOR 05 // THE ESSENCE — UNLOCKED',
        spectrum:    'SECTOR 06 // THE SPECTRUM — UNLOCKED',
        vision:      'SECTOR 07 // THE VISION — UNLOCKED',
        pricing:     'SECTOR 08 // THE ACCESS — UNLOCKED',
        council:     'SECTOR 09 // THE COUNCIL — UNLOCKED',
        trust:       'SECTOR 10 // THE TRUST — UNLOCKED',
    };

    // Vault DOM references
    const vaultOverlay    = document.getElementById('vault-overlay');
    const vaultLeft       = document.querySelector('.vault-panel-left');
    const vaultRight      = document.querySelector('.vault-panel-right');
    const vaultLaser      = document.getElementById('vault-laser-grid');
    const vaultSeam       = document.getElementById('vault-seam');
    const vaultFog        = document.getElementById('vault-fog');
    const vaultKeypad     = document.getElementById('vault-keypad');
    const vaultScreen     = document.getElementById('vault-keypad-screen');
    const vaultInteriorBg = document.getElementById('vault-interior-bg');
    const vaultInteriorImg= document.getElementById('vault-interior-img');
    const vaultLabel      = document.getElementById('vault-sector-label');

    // Spawn chrome orbs into the overlay
    function spawnOrbs() {
        document.querySelectorAll('.vault-orb').forEach(o => o.remove());
        const orbSizes = [18,24,14,30,20,16,26,12,22,18,28,15,20,24,16];
        orbSizes.forEach((size, i) => {
            const orb = document.createElement('div');
            orb.className = 'vault-orb';
            orb.style.width  = size + 'px';
            orb.style.height = size + 'px';
            orb.style.left   = (15 + Math.random() * 70) + '%';
            orb.style.bottom = (-20 + Math.random() * 20) + 'px';
            orb.style.zIndex = '4';
            const delay    = 0.1 + Math.random() * 0.8;
            const duration = 2.5 + Math.random() * 1.5;
            orb.style.animation = `orbRise ${duration}s ${delay}s ease-out forwards`;
            vaultOverlay.appendChild(orb);
        });
    }

    function playVaultAudio(ctx, type) {
        if (ctx.state === 'suspended') ctx.resume();
        const gain = ctx.createGain();
        gain.connect(ctx.destination);
        if (type === 'lock') {
            // Red laser hum
            const osc = ctx.createOscillator();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(80, ctx.currentTime);
            gain.gain.setValueAtTime(0.08, ctx.currentTime);
            gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
            osc.connect(gain); osc.start(); osc.stop(ctx.currentTime + 0.8);
        } else if (type === 'grant') {
            // Access granted beep
            const osc = ctx.createOscillator();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(800, ctx.currentTime);
            osc.frequency.setValueAtTime(1200, ctx.currentTime + 0.1);
            gain.gain.setValueAtTime(0.15, ctx.currentTime);
            gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.2);
            osc.connect(gain); osc.start(); osc.stop(ctx.currentTime + 0.2);
        } else if (type === 'hiss') {
            // Pneumatic door hiss
            const bufferSize = ctx.sampleRate * 1.5;
            const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1);
            const source = ctx.createBufferSource();
            source.buffer = buffer;
            const filter = ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.value = 2000;
            filter.Q.value = 0.5;
            gain.gain.setValueAtTime(0.25, ctx.currentTime);
            gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.5);
            source.connect(filter); filter.connect(gain);
            source.start(); source.stop(ctx.currentTime + 1.5);
        }
    }

    function runVaultSequence(sectionId, audioCtx, onComplete) {
        const imgSrc = SECTOR_VAULT_IMAGES[sectionId] || '';
        const label  = SECTOR_LABELS[sectionId] || (sectionId.toUpperCase() + ' — UNLOCKED');

        // Reset vault state (doors closed, laser on)
        vaultLeft.classList.remove('open');
        vaultRight.classList.remove('open');
        vaultOverlay.classList.add('active');
        vaultInteriorImg.src = imgSrc;
        vaultInteriorBg.classList.remove('visible');
        vaultFog.classList.remove('visible');
        vaultSeam.classList.remove('glow');
        vaultLabel.classList.remove('visible');
        vaultLabel.textContent = label;
        vaultScreen.textContent = 'LOCKED';
        vaultScreen.classList.remove('granted');
        document.querySelectorAll('.vault-orb').forEach(o => o.remove());

        // BEAT 1 (0s): Show laser grid + keypad, lock audio
        vaultLaser.classList.add('visible');
        vaultKeypad.classList.add('visible');
        if (audioCtx) playVaultAudio(audioCtx, 'lock');

        // BEAT 2 (1.0s): Flicker laser, access granted
        setTimeout(() => {
            vaultLaser.classList.add('flicker');
            setTimeout(() => {
                vaultLaser.classList.remove('visible', 'flicker');
                vaultScreen.textContent = 'GRANTED';
                vaultScreen.classList.add('granted');
                vaultSeam.classList.add('glow');
                if (audioCtx) playVaultAudio(audioCtx, 'grant');
            }, 400);
        }, 1000);

        // BEAT 3 (1.6s): Doors slide open, hiss audio
        setTimeout(() => {
            vaultLeft.classList.add('open');
            vaultRight.classList.add('open');
            if (audioCtx) playVaultAudio(audioCtx, 'hiss');
        }, 1600);

        // BEAT 4 (2.4s): Fog surges, interior bg appears
        setTimeout(() => {
            vaultFog.classList.add('visible');
            vaultInteriorBg.classList.add('visible');
        }, 2400);

        // BEAT 5 (3.0s): Orbs rise, keypad & seam fade, sector label
        setTimeout(() => {
            spawnOrbs();
            vaultLabel.classList.add('visible');
            vaultKeypad.classList.remove('visible');
            vaultSeam.classList.remove('glow');
        }, 3000);

        // END (4.3s): Dismiss overlay, call back
        setTimeout(() => {
            vaultOverlay.classList.remove('active');
            vaultFog.classList.remove('visible');
            vaultLabel.classList.remove('visible');
            vaultInteriorBg.classList.remove('visible');
            vaultKeypad.classList.remove('visible');
            vaultScreen.classList.remove('granted');
            document.querySelectorAll('.vault-orb').forEach(o => o.remove());
            if (onComplete) onComplete();
        }, 4300);
    }

    // =========================================================
    // INTERSECTION OBSERVER — triggers vault on first enter
    // =========================================================
    const observerOptions = { threshold: 0.1, rootMargin: '0px' };
    let vaultRunning = false;

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const sectionId = entry.target.id;

                // Always activate the section class & update background
                entry.target.classList.add('active');
                document.querySelectorAll('.bg-layer').forEach(layer => {
                    layer.classList.toggle('active', layer.getAttribute('data-bg') === sectionId);
                });
                document.querySelectorAll('.sector-dot').forEach(dot => {
                    dot.classList.toggle('active', dot.getAttribute('data-sector') === sectionId);
                });

                // Auto-reveal disabled per user request
            }
        });
    }, observerOptions);

    function startSectorObserver() {
        const sections = document.querySelectorAll('section');
        sections.forEach(section => observer.observe(section));
    }

    // Spacebar trigger for cinematic reveal
    window.addEventListener('keydown', (e) => {
        if (e.code === 'Space' && !vaultRunning) {
            e.preventDefault(); // Prevent page scrolling
            const activeSection = document.querySelector('section.active');
            if (activeSection) {
                vaultRunning = true;
                runVaultSequence(activeSection.id, window._scentiaAudioCtx, () => {
                    vaultRunning = false;
                });
            }
        }
    });

    // Navbar scroll — passive listener
    const nav = document.querySelector('.nav-clinical');
    window.addEventListener('scroll', () => {
        nav.classList.toggle('scrolled', window.scrollY > 100);
    }, { passive: true });

    // Hero parallax — RAF-throttled
    const heroVisual = document.querySelector('.hero-visual img');
    if (heroVisual) {
        let heroMouseX = 0, heroMouseY = 0, heroRafPending = false;
        window.addEventListener('mousemove', (e) => {
            heroMouseX = e.clientX;
            heroMouseY = e.clientY;
            if (!heroRafPending) {
                heroRafPending = true;
                requestAnimationFrame(() => {
                    const moveX = (heroMouseX - window.innerWidth / 2) * 0.008;
                    const moveY = (heroMouseY - window.innerHeight / 2) * 0.008;
                    heroVisual.style.transform = `translate3d(${moveX}px, ${moveY}px, 0)`;
                    heroRafPending = false;
                });
            }
        }, { passive: true });
    }

    // Surgical Pulse Effect on Mouse Down — removed (caused full-viewport repaint on every click)

    // Cursor Tracking — RAF-throttled for smooth 60fps
    const cursorGlow = document.querySelector('.cursor-glow');
    if (cursorGlow) {
        let mouseX = 0, mouseY = 0;
        let currentX = 0, currentY = 0;
        let cursorRafId = null;

        window.addEventListener('mousemove', (e) => {
            mouseX = e.clientX;
            mouseY = e.clientY;
        }, { passive: true });

        function updateCursor() {
            currentX += (mouseX - currentX) * 0.12;
            currentY += (mouseY - currentY) * 0.12;
            cursorGlow.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%)`;
            cursorRafId = requestAnimationFrame(updateCursor);
        }
        updateCursor();
    }

    // Button Click Feedback only (magnetic removed — too many listeners on scroll)
    const buttons = document.querySelectorAll('.btn-clinical');
    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            btn.style.boxShadow = '0 0 30px rgba(168, 195, 188, 0.3)';
            setTimeout(() => { btn.style.boxShadow = ''; }, 250);
        });
    });

    // Neural Network Canvas — throttled to ~30fps
    const mist = document.querySelector('.mist');
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;opacity:0.08;pointer-events:none;';
    mist.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    let nodes = [];
    const MAX_DIST = 130;
    const FRAME_INTERVAL = 1000 / 30; // 30fps cap
    let lastFrameTime = 0;

    function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        // Rebuild nodes on resize
        nodes = [];
        for (let i = 0; i < 18; i++) nodes.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            vx: (Math.random() - 0.5) * 0.15,
            vy: (Math.random() - 0.5) * 0.15
        });
    }
    window.addEventListener('resize', resize, { passive: true });
    resize();

    function draw(timestamp) {
        if (timestamp - lastFrameTime < FRAME_INTERVAL) {
            requestAnimationFrame(draw);
            return;
        }
        lastFrameTime = timestamp;

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = '#A8C3BC';
        ctx.lineWidth = 0.4;

        for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];
            n.x += n.vx;
            n.y += n.vy;
            if (n.x < 0 || n.x > canvas.width) n.vx *= -1;
            if (n.y < 0 || n.y > canvas.height) n.vy *= -1;

            for (let j = i + 1; j < nodes.length; j++) {
                const dx = n.x - nodes[j].x;
                const dy = n.y - nodes[j].y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < MAX_DIST) {
                    ctx.globalAlpha = (1 - dist / MAX_DIST) * 0.6;
                    ctx.beginPath();
                    ctx.moveTo(n.x, n.y);
                    ctx.lineTo(nodes[j].x, nodes[j].y);
                    ctx.stroke();
                }
            }
        }
        ctx.globalAlpha = 1;
        requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);

    // --- Cinematic Loader ---
    const loader = document.getElementById('cinematic-loader');
    if(loader) {
        const fill = document.querySelector('.loader-progress-fill');
        const pct = document.querySelector('.loader-percentage');
        const logs = [
            { el: document.getElementById('log-1'), text: 'LIMBIC PATHWAY: MAPPED', time: 800 },
            { el: document.getElementById('log-2'), text: 'MOLECULAR PROFILE: LOADING', time: 1600 },
            { el: document.getElementById('log-3'), text: 'AMYGDALA SYNC: READY', time: 2400 }
        ];
        const welcome = document.querySelector('.loader-welcome');

        // Prevent scrolling while loading
        document.body.style.overflow = 'hidden';

        let progress = 0;
        const interval = setInterval(() => {
            progress += Math.floor(Math.random() * 3) + 1;
            if(progress > 100) progress = 100;
            fill.style.width = progress + '%';
            pct.textContent = progress + '%';
            if(progress === 100) clearInterval(interval);
        }, 80);

        logs.forEach(log => {
            setTimeout(() => {
                log.el.textContent = log.text;
                log.el.classList.add('visible');
            }, log.time);
        });

        setTimeout(() => {
            welcome.style.opacity = '1';
        }, 3400);

        setTimeout(() => {
            loader.style.opacity = '0';
            setTimeout(() => {
                loader.style.visibility = 'hidden';
                document.body.style.overflow = ''; // Restore scrolling
                startSectorObserver(); // Start observing sectors after loader is gone
            }, 800);
        }, 4200);
    }

    // --- Universal Modal System ---
    const modalOverlay = document.getElementById('modal-overlay');
    const modalClose = document.getElementById('modal-close');
    const modalContent = document.getElementById('modal-content-area');

    const modalTemplates = {
        beta: `
            <div class="modal-header">PROTOCOL_04 // BETA ACCESS REQUEST</div>
            <input type="text" class="modal-input" placeholder="FULL NAME">
            <input type="email" class="modal-input" placeholder="EMAIL">
            <select class="modal-select">
                <option value="" disabled selected>ORGANIZATION / ROLE</option>
                <option value="individual">Individual</option>
                <option value="clinician">Clinician</option>
                <option value="researcher">Researcher</option>
                <option value="investor">Investor</option>
            </select>
            <select class="modal-select">
                <option value="" disabled selected>PRIMARY USE CASE</option>
                <option value="anxiety">Anxiety / PTSD</option>
                <option value="sleep">Sleep</option>
                <option value="performance">Peak Performance</option>
                <option value="other">Other</option>
            </select>
            <input type="text" class="modal-input" placeholder="REFERRAL CODE (OPTIONAL)">
            <button class="modal-submit">SUBMIT BIOMETRIC REQUEST</button>
            <div class="modal-status-bar">
                <div style="margin-bottom: 10px;">
                    <div style="width: 100%; background: rgba(255,255,255,0.1); height: 10px; border-radius: 5px; overflow: hidden;">
                        <div style="width: 84.7%; background: var(--accent); height: 100%;"></div>
                    </div>
                    <div style="display: flex; justify-content: space-between; margin-top: 5px;">
                        <span>STATUS: 847 of 1,000 Beta Slots Claimed.</span>
                        <span>QUEUE POSITION: CALCULATING...</span>
                    </div>
                </div>
                ⚠ By submitting, you consent to receive our clinical brief and acknowledge data handling under HIPAA_GRADE protocols. Data is never sold.
            </div>
        `,
        inquiry: `
            <div class="modal-header">INSTITUTIONAL_ACCESS // SECTOR_01</div>
            <input type="text" class="modal-input" placeholder="Organization Name">
            <select class="modal-select">
                <option value="" disabled selected>Organization Type</option>
                <option value="hospital">Hospital / Rehab</option>
                <option value="corporate">Corporate Wellness</option>
                <option value="research">Research Facility</option>
            </select>
            <input type="text" class="modal-input" placeholder="Estimated Staff/Beds">
            <input type="text" class="modal-input" placeholder="Your Role">
            <input type="email" class="modal-input" placeholder="Email">
            <button class="modal-submit">INITIATE INSTITUTIONAL DIALOGUE</button>
            <div class="modal-status-bar">A Scentia Clinical Liaison will respond within 48 hours.</div>
        `,
        waitlist: `
            <div class="modal-header">BETA_WAITLIST // GENESIS COHORT</div>
            <input type="text" class="modal-input" placeholder="YOUR NAME">
            <input type="email" class="modal-input" placeholder="YOUR EMAIL">
            <select class="modal-select">
                <option value="" disabled selected>USE CASE</option>
                <option>Anxiety / PTSD</option>
                <option>Sleep</option>
                <option>Focus</option>
            </select>
            <button class="modal-submit">CLAIM YOUR SLOT</button>
            <div class="modal-status-bar">
                ⬛⬛⬛⬛⬛⬛⬛⬛⬜⬜ 847/1000 slots claimed<br>NEXT COHORT: Q3 2026
            </div>
        `,
        synth_peace: `
            <div class="modal-header">COMPOUND_01 // PEACE</div>
            <div style="color: var(--text-mid); font-size: 0.9rem; margin-bottom: 2rem; line-height: 1.6;">
                <span style="color: var(--accent);">Primary Agent:</span> 16-Androstene-3β-ol (AND)<br>
                <span style="color: var(--accent);">Effect Pathway:</span> Amygdala → HPA Axis suppression<br>
                <span style="color: var(--accent);">Onset Time:</span> 4.8 seconds<br>
                <span style="color: var(--accent);">Duration:</span> ~40–90 minutes<br>
                <span style="color: var(--accent);">Indicated For:</span> Panic attacks, acute anxiety, pre-surgical calm<br>
                <span style="color: var(--accent);">Contraindications:</span> None identified (sterile, non-ingested)<br>
                <span style="color: var(--accent);">Clinical Score:</span> 9.2 / 10 in Phase I trials
            </div>
            <button class="modal-submit">REQUEST SYNTHESIS PROFILE</button>
        `,
        synth_focus: `
            <div class="modal-header">COMPOUND_02 // FOCUS</div>
            <div style="color: var(--text-mid); font-size: 0.9rem; margin-bottom: 2rem; line-height: 1.6;">
                <span style="color: var(--accent);">Primary Agent:</span> Androstenedione + β-pinene (custom)<br>
                <span style="color: var(--accent);">Effect Pathway:</span> Prefrontal cortex activation, norepinephrine spike<br>
                <span style="color: var(--accent);">Onset Time:</span> 6.1 seconds<br>
                <span style="color: var(--accent);">Duration:</span> ~60–120 minutes<br>
                <span style="color: var(--accent);">Indicated For:</span> Deep work, exam prep, flow-state entry<br>
                <span style="color: var(--accent);">Contraindications:</span> Not recommended before sleep<br>
                <span style="color: var(--accent);">Clinical Score:</span> 8.7 / 10
            </div>
            <button class="modal-submit">REQUEST SYNTHESIS PROFILE</button>
        `,
        synth_sleep: `
            <div class="modal-header">COMPOUND_03 // SLEEP</div>
            <div style="color: var(--text-mid); font-size: 0.9rem; margin-bottom: 2rem; line-height: 1.6;">
                <span style="color: var(--accent);">Primary Agent:</span> Bisabolol + custom endogenous ester blend<br>
                <span style="color: var(--accent);">Effect Pathway:</span> Pineal gland melatonin amplification, HRV drop trigger<br>
                <span style="color: var(--accent);">Onset Time:</span> 8.3 seconds<br>
                <span style="color: var(--accent);">Duration:</span> Circadian (6–8hr)<br>
                <span style="color: var(--accent);">Indicated For:</span> Insomnia, shift workers, jet lag protocols<br>
                <span style="color: var(--accent);">Contraindications:</span> Do not use with alertness compounds<br>
                <span style="color: var(--accent);">Clinical Score:</span> 9.0 / 10
            </div>
            <button class="modal-submit">REQUEST SYNTHESIS PROFILE</button>
        `,
        synth_alpha: `
            <div class="modal-header">COMPOUND_04 // ALPHA</div>
            <div style="color: var(--text-mid); font-size: 0.9rem; margin-bottom: 2rem; line-height: 1.6;">
                <span style="color: var(--accent);">Primary Agent:</span> DHEA-derived androstenol + testosterone precursors<br>
                <span style="color: var(--accent);">Effect Pathway:</span> HPA axis → cortisol suppression, dopamine prime<br>
                <span style="color: var(--accent);">Onset Time:</span> 5.5 seconds<br>
                <span style="color: var(--accent);">Duration:</span> ~90–150 minutes<br>
                <span style="color: var(--accent);">Indicated For:</span> Public speaking, leadership presence, competitive performance<br>
                <span style="color: var(--accent);">Contraindications:</span> Sensitive populations — clinical consult advised<br>
                <span style="color: var(--accent);">Clinical Score:</span> 8.4 / 10
            </div>
            <button class="modal-submit">REQUEST SYNTHESIS PROFILE</button>
        `,
        synth_euphoria: `
            <div class="modal-header">COMPOUND_05 // EUPHORIA</div>
            <div style="color: var(--text-mid); font-size: 0.9rem; margin-bottom: 2rem; line-height: 1.6;">
                <span style="color: var(--accent);">Primary Agent:</span> Proprietary dopamine-pathway agonist blend (Patent Pending)<br>
                <span style="color: var(--accent);">Effect Pathway:</span> Nucleus accumbens activation, serotonin cascade<br>
                <span style="color: var(--accent);">Onset Time:</span> 3.9 seconds<br>
                <span style="color: var(--accent);">Duration:</span> ~20–45 minutes<br>
                <span style="color: var(--accent);">Indicated For:</span> Addiction recovery (reward replacement), depression protocol<br>
                <span style="color: var(--accent);">Contraindications:</span> Not for recreational use. Prescription-adjacent — clinical supervision required.<br>
                <span style="color: #ff4a4a; display: block; margin-top: 1rem;">Status: ⚠ RESTRICTED — Institutional Access Only</span>
            </div>
            <button class="modal-submit" style="background: #ff4a4a; color: #fff;">REQUEST ACCESS CLEARANCE</button>
        `,
        initiate: `
            <div class="modal-header">INDIVIDUAL_ONBOARDING // INIT</div>
            <div style="color: var(--accent); margin-bottom: 1rem; font-size: 0.8rem;">Step 1: Identity & Address</div>
            <input type="text" class="modal-input" placeholder="Name">
            <input type="email" class="modal-input" placeholder="Email">
            <input type="text" class="modal-input" placeholder="Shipping Address">
            <div style="color: var(--accent); margin-bottom: 1rem; font-size: 0.8rem;">Step 2: Baseline Profile</div>
            <select class="modal-select">
                <option value="" disabled selected>Primary Concern</option>
                <option>Anxiety</option>
                <option>Sleep</option>
                <option>Focus</option>
                <option>Confidence</option>
            </select>
            <div style="margin-bottom: 1.5rem; border: 1px dashed rgba(255,255,255,0.2); padding: 1rem; text-align: center; color: var(--text-mid); font-size: 0.8rem; cursor: pointer;">
                [ Upload HRV baseline (optional) ]
            </div>
            <div style="color: var(--accent); margin-bottom: 1rem; font-size: 0.8rem;">Step 3: Consent</div>
            <label style="display: flex; gap: 10px; font-size: 0.8rem; color: var(--text-mid); margin-bottom: 0.5rem;"><input type="checkbox"> I consent to 7-day biosample collection under Scentia's HIPAA protocols.</label>
            <label style="display: flex; gap: 10px; font-size: 0.8rem; color: var(--text-mid);"><input type="checkbox"> I understand my raw biodata is never sold or shared.</label>
            
            <button class="modal-submit">INITIATE PROTOCOL — $499</button>
            <div class="modal-status-bar">
                Includes: Wearable sensor kit + Lab analysis + 1× personalized cartridge<br>Ships in: 5–7 business days
            </div>
        `,
        subscribe: `
            <div class="modal-header">SUBSCRIBER_LOOP // ACTIVATE</div>
            <select class="modal-select">
                <option value="" disabled selected>Hub Color</option>
                <option>Obsidian</option>
                <option>Clinical White</option>
                <option>Titanium</option>
            </select>
            <select class="modal-select">
                <option value="" disabled selected>Primary Compound</option>
                <option>Peace</option>
                <option>Focus</option>
                <option>Sleep</option>
                <option>Alpha</option>
            </select>
            <select class="modal-select">
                <option value="" disabled selected>Billing</option>
                <option>Monthly ($65/mo)</option>
                <option>Quarterly (Save 15%)</option>
            </select>
            <input type="text" class="modal-input" placeholder="Name">
            <input type="email" class="modal-input" placeholder="Email">
            <input type="text" class="modal-input" placeholder="Card Number (Encrypted)">
            <button class="modal-submit">ACTIVATE LOOP — $199 setup + $65/mo</button>
            <div class="modal-status-bar" style="text-align: left; line-height: 1.6;">
                What you get:<br>
                ✓ Scentia IoT Hub (smart diffuser, HRV-linked)<br>
                ✓ Monthly personalized cartridge<br>
                ✓ Companion app access (iOS/Android)<br>
                ✓ 24/7 Clinical Chat Support<br>
                ✓ Cancel anytime
            </div>
        `,
        inquire: `
            <div class="modal-header">ENTERPRISE_B2B // CLEARANCE REQUEST</div>
            <input type="text" class="modal-input" placeholder="Organization">
            <select class="modal-select">
                <option value="" disabled selected>Facility Type</option>
                <option>Rehab</option>
                <option>Hospital</option>
                <option>Corporate</option>
                <option>Transit</option>
                <option>Research</option>
            </select>
            <input type="text" class="modal-input" placeholder="Rooms/Units">
            <select class="modal-select">
                <option value="" disabled selected>Annual Budget</option>
                <option>&lt;$10k</option>
                <option>$10–50k</option>
                <option>$50k+</option>
            </select>
            <input type="text" class="modal-input" placeholder="Contact Name">
            <input type="email" class="modal-input" placeholder="Email">
            <button class="modal-submit">SUBMIT — A CLINICAL LIAISON RESPONDS IN 24HR</button>
            <div class="modal-status-bar" style="text-align: left; line-height: 1.6;">
                Includes:<br>
                ✓ Custom facility-wide deployment<br>
                ✓ Staff training protocol<br>
                ✓ Quarterly biodata audits<br>
                ✓ Relapse prevention frameworks<br>
                ✓ White-label option available
            </div>
        `,
        case_0047: `
            <div class="modal-header">CASE_FILE_0047 // PEACE_01 PROTOCOL</div>
            <div style="color: var(--text-mid); font-size: 0.9rem; line-height: 1.6; max-height: 70vh; overflow-y: auto; padding-right: 10px; text-align: left;">
                <p><span style="color: var(--accent);">Subject:</span> Female, 34 | Former Civilian Contractor (High-Conflict Zone)</p>
                <p><span style="color: var(--accent);">Diagnosis:</span> PTSD and Generalized Anxiety Disorder (GAD)</p>
                
                <div style="margin-top: 1.5rem; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 1rem;">
                    <h4 style="color: var(--text-high); font-size: 0.8rem; margin-bottom: 0.5rem; letter-spacing: 0.1em;">THE CHALLENGE:</h4>
                    <p>Despite years of medication and CBT, the subject suffered from severe "biological hijacking." Traditional grounding techniques failed because her prefrontal cortex would "go offline" during panic episodes, making cognitive intervention impossible.</p>
                </div>

                <div style="margin-top: 1.5rem; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 1rem;">
                    <h4 style="color: var(--text-high); font-size: 0.8rem; margin-bottom: 0.5rem; letter-spacing: 0.1em;">THE SCENTIA INTERVENTION:</h4>
                    <p>Biosensors captured her unique "peak-calm" pheromone signature (dominated by trust-signal compound <span style="color: var(--accent);">16-androstene-3β-ol</span>) during a rare window of morning rest. This exact molecular ratio was synthesized and deployed via the <span style="color: var(--accent);">Scentia IoT Hub</span> whenever her HRV signaled an impending spike.</p>
                </div>

                <div style="margin-top: 1.5rem; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 1rem;">
                    <h4 style="color: var(--text-high); font-size: 0.8rem; margin-bottom: 0.5rem; letter-spacing: 0.1em;">KEY OUTCOMES (30-DAY TRIAL):</h4>
                    <ul style="list-style: none; padding: 0;">
                        <li style="margin-bottom: 0.5rem;">• <span style="color: var(--accent);">GAD-7 Score:</span> Dropped from <span style="color: var(--text-high);">18 (Severe)</span> to <span style="color: var(--accent);">6 (Mild)</span>.</li>
                        <li style="margin-bottom: 0.5rem;">• <span style="color: var(--accent);">Panic Episodes:</span> Frequency decreased by <span style="color: var(--text-high);">81%</span>; average duration plummeted from 14 minutes to <span style="color: var(--accent);">2.1 minutes</span>.</li>
                    </ul>
                </div>

                <div style="margin-top: 1.5rem; padding: 1.5rem; background: rgba(168,195,188,0.05); border-left: 2px solid var(--accent); border-radius: 2px;">
                    <p style="font-style: italic; margin: 0; color: var(--text-high);">"The Hub doesn't ask anything of me... it's the first time anything has worked faster than the panic itself."</p>
                </div>
                
                <div class="modal-status-bar" style="margin-top: 2rem; border-top: 1px solid rgba(255,255,255,0.05); padding-top: 1rem;">
                    STATUS: DECLASSIFIED // CASE_PROTOCOL: PEACE_01
                </div>
            </div>
        `,
        case_0102: `
            <div class="modal-header">CASE_FILE_0102 // SLEEP_03 PROTOCOL</div>
            <div style="color: var(--text-mid); font-size: 0.9rem; line-height: 1.6; max-height: 70vh; overflow-y: auto; padding-right: 10px; text-align: left;">
                <p><span style="color: var(--accent);">Subject:</span> Male, 41 | Senior Operations Director</p>
                <p><span style="color: var(--accent);">Diagnosis:</span> Chronic Insomnia secondary to Occupational Hypervigilance</p>
                
                <div style="margin-top: 1.5rem; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 1rem;">
                    <h4 style="color: var(--text-high); font-size: 0.8rem; margin-bottom: 0.5rem; letter-spacing: 0.1em;">THE CHALLENGE:</h4>
                    <p>A high-functioning executive whose nervous system treated sleep as a threat. He suffered from a "cortisol feedback loop," waking up consistently at 3:00 AM to run mental threat assessments, leaving him with critically low REM sleep (12%).</p>
                </div>

                <div style="margin-top: 1.5rem; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 1rem;">
                    <h4 style="color: var(--text-high); font-size: 0.8rem; margin-bottom: 0.5rem; letter-spacing: 0.1em;">THE SCENTIA INTERVENTION:</h4>
                    <p>Analysis identified a narrow 22-minute Sunday morning window as his only deep-rest state. Scentia isolated his specific <span style="color: var(--accent);">bisabolol-dominant</span> ester signature. The Hub was programmed to deploy this compound 30 minutes before bed and via micro-doses triggered by mid-night arousal detection.</p>
                </div>

                <div style="margin-top: 1.5rem; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 1rem;">
                    <h4 style="color: var(--text-high); font-size: 0.8rem; margin-bottom: 0.5rem; letter-spacing: 0.1em;">KEY OUTCOMES (14-DAY TRIAL):</h4>
                    <ul style="list-style: none; padding: 0;">
                        <li style="margin-bottom: 0.5rem;">• <span style="color: var(--accent);">Sleep Quality:</span> REM sleep <span style="color: var(--text-high);">doubled</span> to 24% (clinical optimal).</li>
                        <li style="margin-bottom: 0.5rem;">• <span style="color: var(--accent);">Efficiency:</span> Sleep onset time dropped by <span style="color: var(--text-high);">72%</span>; return-to-sleep time after awakening fell from 47 minutes to just <span style="color: var(--accent);">4 minutes</span>.</li>
                    </ul>
                </div>

                <div style="margin-top: 1.5rem; padding: 1.5rem; background: rgba(168,195,188,0.05); border-left: 2px solid var(--accent); border-radius: 2px;">
                    <p style="font-style: italic; margin: 0; color: var(--text-high);">"I didn’t have to be conscious for it to work... my team noticed before I did. Apparently, I stopped sending emails at 2 AM."</p>
                </div>

                <div style="margin-top: 2rem; border-top: 2px solid var(--accent); padding-top: 1rem; font-family: var(--font-tech); font-size: 0.7rem; color: var(--text-low); opacity: 0.8;">
                    <span style="color: var(--accent);">PHYSICIAN’S FINAL NOTE:</span> Both cases demonstrate that Scentia compounds do not merely mask symptoms but actively interrupt physiological feedback loops (amygdala or cortisol driven). By removing the "cognitive burden" of treatment, these protocols achieve clinical significance where traditional methods plateau.
                </div>

                <div class="modal-status-bar" style="margin-top: 2rem; border-top: 1px solid rgba(255,255,255,0.05); padding-top: 1rem;">
                    STATUS: DECLASSIFIED // CASE_PROTOCOL: SLEEP_03
                </div>
            </div>
        `
    };

    function openModal(type) {
        if(modalTemplates[type]) {
            modalContent.innerHTML = modalTemplates[type];
            modalOverlay.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    }

    if(modalClose) {
        modalClose.addEventListener('click', () => {
            modalOverlay.classList.remove('active');
            document.body.style.overflow = '';
        });
    }

    if(modalOverlay) {
        modalOverlay.addEventListener('click', (e) => {
            if(e.target === modalOverlay) {
                modalOverlay.classList.remove('active');
                document.body.style.overflow = '';
            }
        });
    }

    // Map buttons to modals
    document.querySelectorAll('.btn-clinical').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const text = btn.textContent.trim().toLowerCase();
            
            if(text.includes('beta protocol 04')) openModal('beta');
            else if(text.includes('institutional inquiry')) openModal('inquiry');
            else if(text.includes('join the beta')) openModal('waitlist');
            else if(text.includes('initiate')) openModal('initiate');
            else if(text.includes('subscribe')) openModal('subscribe');
            else if(text.includes('inquire')) openModal('inquire');
            else if(text.includes('synthesize')) {
                // Determine which compound based on parent card
                const card = btn.closest('.emotion-card');
                if(card) {
                    const title = card.querySelector('h3').textContent.toLowerCase();
                    if(title.includes('peace')) openModal('synth_peace');
                    else if(title.includes('focus')) openModal('synth_focus');
                    else if(title.includes('sleep')) openModal('synth_sleep');
                    else if(title.includes('alpha')) openModal('synth_alpha');
                    else if(title.includes('euphoria')) openModal('synth_euphoria');
                }
            }
        });
    });

    // --- Phase 2: Visualizations ---

    // 1. Metric Counters
    const counters = document.querySelectorAll('.metric-counter');
    const startCounters = () => {
        counters.forEach(counter => {
            const updateCount = () => {
                const target = +counter.getAttribute('data-target');
                const isDecimal = counter.getAttribute('data-decimal') === 'true';
                const count = +counter.innerText;
                const speed = 100;
                const inc = target / speed;

                if (count < target) {
                    counter.innerText = isDecimal ? (count + inc).toFixed(1) : Math.ceil(count + inc);
                    setTimeout(updateCount, 20);
                } else {
                    counter.innerText = isDecimal ? target.toFixed(1) : target;
                }
            };
            updateCount();
        });
    };

    const metricsSection = document.getElementById('metrics');
    if(metricsSection) {
        const observer = new IntersectionObserver((entries) => {
            if(entries[0].isIntersecting) {
                startCounters();
                observer.disconnect();
            }
        }, { threshold: 0.5 });
        observer.observe(metricsSection);
    }

    // 2. HRV Demo Interaction
    const hrvBtn = document.getElementById('trigger-hrv-btn');
    const hrvNormal = document.getElementById('hrv-path-normal');
    const hrvSpike = document.getElementById('hrv-path-spike');
    const hrvStatus = document.getElementById('hrv-status-text');
    const hrvTimer = document.getElementById('hrv-timer');
    const vaultBtn = document.getElementById('btn-vault-open');

    if(hrvBtn) {
        let timerInterval;
        hrvBtn.addEventListener('click', () => {
            // Trigger Spike
            hrvNormal.style.display = 'none';
            hrvSpike.style.display = 'block';
            hrvStatus.textContent = 'DISTRESS DETECTED';
            hrvStatus.style.color = '#ff4a4a';
            hrvBtn.style.pointerEvents = 'none';
            hrvBtn.innerHTML = 'DEPLOYING SCENTIA... <span class="scan-line"></span>';
            hrvBtn.style.color = 'var(--text-mid)';
            hrvBtn.style.borderColor = 'var(--text-mid)';

            // Timer Logic
            if(hrvTimer) {
                hrvTimer.style.opacity = '1';
                hrvTimer.style.color = '#ff4a4a';
                hrvTimer.style.textShadow = 'none';
                let ms = 0;
                hrvTimer.textContent = '0.0s';
                timerInterval = setInterval(() => {
                    ms += 100;
                    hrvTimer.textContent = (ms / 1000).toFixed(1) + 's';
                }, 100);
            }

            // Reset after 2.4 seconds
            setTimeout(() => {
                clearInterval(timerInterval);
                hrvSpike.style.display = 'none';
                hrvNormal.style.display = 'block';
                hrvStatus.textContent = 'LIMBIC RESET COMPLETE';
                hrvStatus.style.color = 'var(--accent)';
                
                if(hrvTimer) {
                    hrvTimer.textContent = '2.4s';
                    hrvTimer.style.color = 'var(--accent)';
                    hrvTimer.style.textShadow = '0 0 20px var(--accent)';
                    setTimeout(() => {
                        hrvTimer.style.opacity = '0';
                    }, 3000);
                }

                hrvBtn.innerHTML = 'TRIGGER DISTRESS SPIKE <span class="scan-line"></span>';
                hrvBtn.style.color = '#ff4a4a';
                hrvBtn.style.borderColor = '#ff4a4a';
                hrvBtn.style.pointerEvents = 'auto';
            }, 2400);
        });
    }

    // --- Audio System ---
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    window._scentiaAudioCtx = audioCtx; // expose for vault engine
    
    function playClickSound() {
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(300, audioCtx.currentTime + 0.1);
        gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.1);
    }

    function playDeploySound() {
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(150, audioCtx.currentTime);
        osc.frequency.linearRampToValueAtTime(50, audioCtx.currentTime + 0.5);
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.5);
    }

    // Attach to buttons
    document.querySelectorAll('.btn-clinical').forEach(btn => {
        btn.addEventListener('click', playClickSound);
    });
    
    // Attach to HRV trigger
    if(hrvBtn) {
        hrvBtn.addEventListener('click', playDeploySound);
    }

    // --- Vault Door Logic ---
    if (vaultBtn) {
        vaultBtn.addEventListener('click', () => {
            const leftDoor = document.querySelector('.vault-door-left');
            const rightDoor = document.querySelector('.vault-door-right');
            
            // Audio effect
            if (audioCtx.state === 'suspended') audioCtx.resume();
            const osc = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(50, audioCtx.currentTime);
            osc.frequency.linearRampToValueAtTime(10, audioCtx.currentTime + 1.5);
            gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
            gainNode.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + 1.5);
            osc.connect(gainNode);
            gainNode.connect(audioCtx.destination);
            osc.start();
            osc.stop(audioCtx.currentTime + 1.5);

            // UI Animation
            vaultBtn.style.opacity = '0';
            vaultBtn.style.pointerEvents = 'none';
            leftDoor.style.borderRightColor = '#fff';
            rightDoor.style.borderLeftColor = '#fff';
            leftDoor.style.boxShadow = 'inset -10px 0 20px rgba(0,0,0,0.8), 5px 0 30px var(--accent)';
            rightDoor.style.boxShadow = 'inset 10px 0 20px rgba(0,0,0,0.8), -5px 0 30px var(--accent)';
            
            setTimeout(() => {
                leftDoor.style.transform = 'translateX(-100%)';
                rightDoor.style.transform = 'translateX(100%)';
            }, 300);
        });
    }

    // --- Pitch Deck PDF Viewer Logic ---
    const openDeckBtn = document.getElementById('open-deck-btn');
    const closePdfBtn = document.getElementById('close-pdf-btn');
    const pdfContainer = document.getElementById('pdf-viewer-container');
    const deckIframe = document.getElementById('deck-iframe');
    const deckOverlay = document.getElementById('deck-overlay');
    const PDF_FILENAME = 'Scentia Pitch Deck.pdf';

    if (openDeckBtn && pdfContainer && deckIframe) {
        openDeckBtn.addEventListener('click', () => {
            playClickSound();
            
            // Show the container
            pdfContainer.style.display = 'block';
            
            // Set the iframe source
            deckIframe.src = PDF_FILENAME;
            
            // Optional: Hide the mockup overlay to reduce visual noise
            if (deckOverlay) deckOverlay.style.opacity = '0';
            
            console.log(`[Scentia] Attempting to load: ${PDF_FILENAME}`);
        });
    }

    if (closePdfBtn && pdfContainer) {
        closePdfBtn.addEventListener('click', () => {
            playClickSound();
            pdfContainer.style.display = 'none';
            deckIframe.src = ''; // Stop loading/playing the PDF
            if (deckOverlay) deckOverlay.style.opacity = '1';
        });
    }

});
