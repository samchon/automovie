# Motion measurements and comparison limits

## Conquest Batch verified benchmark (`3a07d1d2c3` / `e23c112407`)

### Conquest Part 1: body setup, SDK performances, basketball and legged (`22f5fc378e` → `9c6db1a6d5` → `3a07d1d2c3`)

Measured by `verification` on `3a07d1d2c3` / `e23c112407` with one warm-up plus 3 trials (`concurrent = 3` disclosed), `orderDiff = 0`, `replayDiff = 0`, `errors = 0`, CLEAN verdicts across all 17 measured SDK cases.

- Body setup (`m-average`): `72.7 ms` median (`94.4 ms` worst).
- `Legged.imprint`: `53.3 ms` median (`67.3 ms` worst).

| SDK case | `22f5fc378e` med ms | `9c6db1a6d5` med ms | `3a07d1d2c3` med ms | Speedup vs Pass 1 / Pass 2 (vs prod `6e5eef9ea8`) | 300 shuf ms (`3a07d1d2c3`) |
| --- | ---: | ---: | ---: | --- | ---: |
| `sdk_walk_2m` | 138.6 | 80.7 | 48.7 | 2.85× / 1.66× (2.82× vs 137.4 ms) | 8.7 |
| `sdk_run` | 149.2 | 73.8 | 104.6 | 1.43× / 0.71× (`concurrent = 3`) | 107.9 |
| `sdk_plank_4` | 2,417.3 | 383.3 | 169.3 | 14.28× / 2.26× | 44.2 |
| `sdk_pushUp_W1` | 2,388.7 | 585.7 | 151.9 | 15.72× / 3.86× (~126× vs 19.22 s) | 75.0 |
| `sdk_pushUp_W2` | 2,664.8 | 502.1 | 170.1 | 15.67× / 2.95× | 79.4 |
| `sdk_sidePlank_R1` | 3,071.2 | 455.2 | 154.0 | 19.94× / 2.96× (~229× vs 35.24 s) | 43.7 |
| `sdk_sidePlank_L2` | 3,105.8 | 623.2 | 172.9 | 17.96× / 3.60× | 54.1 |
| `sdk_crawl_1` | 31,860.1 | 919.4 | 335.0 | 95.10× / 2.74× | 186.5 |
| `sdk_bearCrawl_1` | 4,114.0 | 625.8 | 352.0 | 11.69× / 1.78× | 290.3 |
| `sdk_inchworm_1` | n/a | n/a | 321.8 | CLEAN | 128.9 |
| `sdk_gesture_stopPalm` | 997.2 | 367.4 | 297.8 | 3.35× / 1.23× | 148.7 |
| `sdk_gesture_clap` | 12,881.6 | 4,646.8 | 1,854.4 | 6.95× / 2.51× | 118.0 |
| `sdk_compose` | 1,914.0 | 817.4 | 363.0 | 5.27× / 2.25× (7.51× vs 2.73 s) | 96.6 |
| `#4986` `boxOut` | n/a | n/a | 27.3 | CLEAN | n/a |
| `#4986` `rebound` | n/a | n/a | 75.5 | CLEAN | n/a |
| `#4986` `layup` (incl. `pickUp`) | n/a | n/a | 466.5 | CLEAN | n/a |
| `#4986` `jumpShot` (incl. `pickUp`) | n/a | n/a | 494.6 | CLEAN | n/a |

### Conquest Part 2: composite takes and legged (`911c046c68`, `concurrent = 9`)

Measured by `verification` via exact `TakeCompute.take` at 30 fps (`concurrent = 9` host load disclosed). `AutoMovieMotionLegged.imprint` measured `62.8 ms` median (`68.3 ms` worst, `samp300` 0.9 ms) and `AutoMovieMotionLegged.plan` `0.5 ms` (`samp300` 0.2 ms).

| Composite take (frames / film s) | Prod `6e5eef9ea8` prep | Pass 2 `a4d0fae56b` prep | Conquest `911c046c68` prep (samp) | Real-time ratio / notes |
| --- | ---: | ---: | ---: | --- |
| `rehearsing-reactions:0` (387 f / 16.1 s) | 22.49 s | 9.11 s | 3.79 s (463.1 ms) | 0.26× RT (5.93× prod, 2.40× Pass 2) |
| `charades:0` (291 f / 12.1 s) | 13.85 s | 5.96 s | 4.86 s (578.3 ms) | 0.45× RT (2.85× prod) |
| `talking-hands:0` (363 f / 15.1 s) | 21.35 s | 8.65 s | 8.59 s (742.7 ms) | 0.62× RT (2.49× prod) |
| `street-corner:0` (414 f / 17.2 s) | 18.06 s | 12.02 s | 9.89 s (1,830.1 ms) | 0.68× RT (1.83× prod) |
| `mat-work:2` (606 f / 25.2 s) | 55.56 s | 8.68 s | 10.29 s (1,004.1 ms) | 0.45× RT (5.40× prod under `concurrent = 9`) |
| `powder-room:0` (346 f / 14.4 s) | 14.10 s | 13.45 s | 11.76 s (280.3 ms) | 0.84× RT (1.20× prod) |
| `driving-a-screw:0` (127 f / 5.2 s) | 21.40 s | 17.76 s | 18.19 s (477.6 ms) | 3.58× RT |
| `wine-toast:2` (89 f / 3.6 s) | 50.67 s | 24.05 s | 24.33 s (49.6 ms) | 6.71× RT (2.08× prod) |
| `victory-lap:1` | error (41.90 s) | refused (53.58 s) | refused (23.07 s) | `w2.thumbsUp#1` hips 2.2 mm in rightThumbDistal (2.32× faster refusal) |
| `a-bicycle-ride:2` | 57.16 s | refused (25.15 s) | refused (28.03 s) | Open reg (`rider.bikeTransfer#1` leg-arm 117.4 mm at 2.012 s, routed to `limbs`) |

## Final uncontended quiet-CPU second-pass benchmark (`22f5fc378e` vs `9c6db1a6d5` / `a4d0fae56b`)

Measured by `verification` with 0 concurrent processes (`start = 0, end = 0`), alternating paired runs, one warm-up plus repeats, `keepNames: false`. Every SDK case recorded `orderDiff = 0`, `replayDiff = 0` and `readRecomp = 0` across forward, reverse and shuffled reads. Part 1 covers body setup and 14 SDK performances (`9c6db1a6d5`); Part 2 composite takes (`a4d0fae56b`) follow below.

### Final Part 1: body setup and SDK performances (`22f5fc378e` → `9c6db1a6d5`)

- Body setup (`m-average`, 1 warm + 3 median): `97.4 → 73.0 ms` (1.34×).

| SDK case | n | Prep `22f5fc378e` med (max) ms | Prep `9c6db1a6d5` med (max) ms | vs Pass 1 (vs prod `6e5eef9ea8`) | Settle `base → curr` ms (speedup) | 300 shuf `base → curr` ms (speedup) |
| --- | ---: | ---: | ---: | --- | ---: | ---: |
| `sdk_sidePlank_R1` | 3 | 3,071.2 (3,228.9) | 455.2 (616.6) | 6.75× (77.4× vs 35.24 s) | 100.3 → 41.6 (2.41×) | 140.1 → 65.3 (2.15×) |
| `sdk_sidePlank_L2` | 3 | 3,105.8 (3,238.4) | 623.2 (678.8) | 4.98× | 103.8 → 62.0 (1.67×) | 131.1 → 59.9 (2.19×) |
| `sdk_pushUp_W2` | 3 | 2,664.8 (2,936.9) | 502.1 (530.0) | 5.31× | 80.1 → 41.9 (1.91×) | 146.7 → 79.0 (1.86×) |
| `sdk_pushUp_W1` | 3 | 2,388.7 (2,707.9) | 585.7 (772.4) | 4.08× (32.8× vs 19.22 s) | 58.2 → 36.9 (1.58×) | 98.3 → 64.2 (1.53×) |
| `sdk_plank_4` | 3 | 2,417.3 (2,488.5) | 383.3 (542.0) | 6.31× | 54.1 → 33.1 (1.63×) | 109.5 → 41.5 (2.64×) |
| `sdk_crawl_1` | 2 | 31,860.1 (32,481.9) | 919.4 (992.0) | 34.65× | 18,234.0 → 303.9 (60.0×) | 3,320.2 → 118.7 (27.97×) |
| `sdk_bearCrawl_1` | 3 | 4,114.0 (4,405.0) | 625.8 (688.9) | 6.57× | 3,949.5 → 466.7 (8.46×) | 3,155.7 → 91.3 (34.58×) |
| `sdk_gesture_clap` | 2 | 12,881.6 (13,149.9) | 4,646.8 (4,713.7) | 2.77× | 4,211.4 → 27.1 (155.4×) | 150.3 → 74.9 (2.01×) |
| `sdk_gesture_palms` | 3 | 1,509.3 (1,595.7) | 641.5 (724.7) | 2.35× | 781.5 → 17.8 (43.9×) | 138.8 → 104.1 (1.33×) |
| `sdk_gesture_stopPalm` | 3 | 997.2 (1,074.1) | 367.4 (370.5) | 2.71× (CLEAN) | 527.5 → 18.9 (27.9×) | 168.1 → 94.4 (1.78×) |
| `sdk_walk_2m` | 5 | 138.6 (163.6) | 80.7 (98.3) | 1.72× (< 100 ms, CLEAN) | 39.9 → 0.1 (399×) | 36.7 → 37.5 (0.98×) |
| `sdk_run` | 5 | 149.2 (186.4) | 73.8 (94.2) | 2.02× (< 75 ms, CLEAN) | 95.2 → 25.4 (3.75×) | 125.5 → 74.0 (1.69×) |
| `sdk_handshake_pair` | 5 | 324.6 (337.0) | 239.4 (296.2) | 1.36× (CLEAN) | 38.3 → 1.6 (24×) | 6.1 → 4.2 (1.45×) |
| `sdk_compose` | 3 | 1,914.0 (2,152.9) | 817.4 (892.9) | 2.34× (3.33× vs 2.73 s, CLEAN) | 837.6 → 15.3 (54.7×) | 54.5 → 54.3 (1.00×) |

12-category self V8 breakdown on `9c6db1a6d5` (ex-inspector, `keepNames: false`):

| SDK case (active ms) | Top exclusive categories and hottest functions |
| --- | --- |
| `sdk:sidePlank_L2` (734 ms) | `3_wholeBodyFit` 244 ms (33.3%); `1_setupInit` 203 ms; `11_allocGC` 60 ms; `8_collisionClearance` 59 ms; `7_fkTransforms` 41 ms; `2_placement` 40 ms; `6_retriesRecovery` 38 ms; `5_targetSearch` 19 ms; `4_localIK` 12 ms; `9_contactValidation` 11 ms; `10_curveGen` 6 ms |
| `sdk:pushUp_W2` (474 ms) | `1_setupInit` 184 ms; `3_wholeBodyFit` 121 ms (25.5%, `solveScaled` 57 ms); `8_collisionClearance` 45 ms (`half5` 13 ms); `2_placement` 37 ms; `7_fkTransforms` 33 ms; `5_targetSearch` 20 ms; `11_allocGC` 19 ms; `4_localIK` 8 ms; `9_contactValidation` 6 ms; `10_curveGen` 2 ms; `6_retriesRecovery` 1 ms |
| `sdk:crawl_1` (1,237 ms) | `1_setupInit` 489 ms; `8_collisionClearance` 209 ms (`runScore` 49 ms, `prepareBilinearBox` 30 ms); `4_localIK` 197 ms (`prepareSwivelReadingRange` 40 ms); `2_placement` 174 ms; `7_fkTransforms` 64 ms; `11_allocGC` 61 ms; `3_wholeBodyFit` 30 ms |
| `sdk:gesture_clap` (4,943 ms) | `1_setupInit` 2,697 ms (`admit` 250 ms, `probeGjkExactCoords` 203 ms, `prepareHumanArmTrajectoryLinks` 151 ms); `8_collisionClearance` 1,202 ms; `11_allocGC` 432 ms; `2_placement` 255 ms; `4_localIK` 150 ms; `9_contactValidation` 105 ms; `7_fkTransforms` 93 ms |
| `sdk:compose` (774 ms) | `1_setupInit` 405 ms (`prepareHumanArmOvershoot` 24 ms, `probeGjkExactCoords` 21 ms); `8_collisionClearance` 129 ms; `4_localIK` 63 ms; `11_allocGC` 60 ms; `3_wholeBodyFit` 41 ms; `2_placement` 33 ms; `9_contactValidation` 18 ms; `7_fkTransforms` 17 ms |

### Final Part 2: composite takes and V8 profiles (`6e5eef9ea8` vs `22f5fc378e` vs `a4d0fae56b`)

Measured by `verification` with alternating matched pairs, warmed JIT and `keepNames: false`; concurrent host processes were `start = 3 / end = 5` (disclosed contention across the paired run). All 8 timed composite takes are faster than both `6e5eef9ea8` and `22f5fc378e` with zero timing regressions (`wine-toast:2` and `powder-room:0` Batch B regressions resolved); `a-bicycle-ride:2` remains an open functional refusal (`rider.bikeTransfer#1 rightUpperLeg 90.8 mm in rightLowerArm`) routed to `limbs`.

| Composite take (frames) | `6e5eef9ea8` prep (samp) | `22f5fc378e` prep (samp) | `a4d0fae56b` prep (samp, ms/f) | vs prod / vs pass1 |
| --- | ---: | ---: | ---: | ---: |
| `mat-work:2` (606 f) | 55.56 s (2,391 ms) | 13.87 s (1,741 ms) | 8.68 s (644 ms, 1.06 ms/f) | 6.40× / 1.60× (samp 3.71× / 2.70×) |
| `rehearsing-reactions:0` (387 f) | 22.49 s (562 ms) | 21.22 s (493 ms) | 9.11 s (437 ms, 1.13 ms/f) | 2.47× / 2.33× |
| `talking-hands:0` (363 f) | 21.35 s (681 ms) | 20.07 s (699 ms) | 8.65 s (492 ms, 1.36 ms/f) | 2.47× / 2.32× |
| `charades:0` (291 f) | 13.85 s (619 ms) | 13.32 s (523 ms) | 5.96 s (460 ms, 1.58 ms/f) | 2.32× / 2.24× |
| `wine-toast:2` (89 f) | 50.67 s (79 ms) | 26.82 s (51 ms) | 24.05 s (56 ms, 0.63 ms/f) | 2.11× / 1.12× |
| `street-corner:0` (414 f) | 18.06 s (1,914 ms) | 14.52 s (1,679 ms) | 12.02 s (1,259 ms, 3.04 ms/f) | 1.50× / 1.21× |
| `driving-a-screw:0` (127 f) | 21.40 s (600 ms) | 21.46 s (665 ms) | 17.76 s (502 ms, 3.95 ms/f) | 1.20× / 1.21× |
| `powder-room:0` (346 f) | 14.10 s (297 ms) | 14.29 s (409 ms) | 13.45 s (291 ms, 0.84 ms/f) | 1.05× / 1.06× |
| `victory-lap:1` | error (41.90 s) | refused (100.72 s) | refused (53.58 s) | 1.88× faster refusal |
| `a-bicycle-ride:2` (426 f) | 57.16 s | 31.14 s | refused (25.15 s) | open reg (`bikeTransfer#1` leg-arm 90.8 mm) |

12-category self V8 breakdown on `a4d0fae56b` (ex-inspector, `keepNames: false`):

| Composite take (active ms) | Top exclusive categories and hottest functions |
| --- | --- |
| `mat-work:2` (12,105 ms) | `3_wholeBodyFit` 3,925 ms (`solveDirection` 858 ms, anon 557 ms, `factorHumanQuadraticBand` 331 ms); `1_setupInit` 3,789 ms; `8_collisionClearance` 1,622 ms (`half5` 694 ms); `11_allocGC` 786 ms; `7_fkTransforms` 622 ms; `2_placement` 517 ms; `6_retriesRecovery` 259 ms; `4_localIK` 234 ms; `5_targetSearch` 172 ms; `9_contactValidation` 123 ms; `10_curveGen` 57 ms |
| `wine-toast:2` (28,891 ms) | `1_setupInit` 12,480 ms; `8_collisionClearance` 10,066 ms (`runScore` 1,997 ms, `prepareBilinearBox` 1,648 ms, `prepareSolveProjection` 1,071 ms; `composeAndScoreIntoSlot` 4,155 ms gone); `2_placement` 2,172 ms; `7_fkTransforms` 1,571 ms (`rF` 939 ms); `11_allocGC` 1,215 ms; `4_localIK` 843 ms; `5_targetSearch` 378 ms |
| `talking-hands:0` (10,543 ms) | `1_setupInit` 4,408 ms; `8_collisionClearance` 2,749 ms (`prepareLinks` 334 ms, `prepareHumanArmSweepHalfStepTravel` 271 ms, `prepareBodyContacts` 261 ms; all four hull/contact hotspots gone); `11_allocGC` 956 ms; `4_localIK` 780 ms; `2_placement` 629 ms; `3_wholeBodyFit` 504 ms; `7_fkTransforms` 287 ms; `9_contactValidation` 170 ms |
| `street-corner:0` (15,405 ms) | `1_setupInit` 7,534 ms; `8_collisionClearance` 3,028 ms (`scoreDirection` 268 ms, `prepareBodyContacts` 252 ms, `preparePhysicalShapeBounds` 239 ms, `prepareEmbedded` 228 ms); `2_placement` 1,284 ms; `11_allocGC` 1,229 ms; `4_localIK` 1,079 ms; `7_fkTransforms` 615 ms; `10_curveGen` 244 ms |

## Uncontended quiet-CPU second-pass interim Batch A (`22f5fc378e` vs `ee462ce2f4`)

Measured by `verification` across Batch A Part 1 (4 concurrent processes) and Part 2 (0 concurrent processes, uncontended), pre-`e63934a13f` body setup and pre-`brace` commits, with `orderDiff = 0.0e+0` byte-identical across all 11 SDK runs:

| SDK case | Prep `22f5fc378e` → `ee462ce2f4` ms (speedup) | Settle `22f5fc378e` → `ee462ce2f4` ms (speedup) | 300 shuf `base → curr` ms (speedup) | Verdict |
| --- | ---: | ---: | ---: | --- |
| Body setup (`m-average`) | 326.7 → 282.4 (1.16×) | n/a | n/a | pre-`e63934a13f` |
| `sdk_gesture_palms` | 1,700.1 → 844.9 (2.01×) | 880.2 → 39.9 (22.1×) | n/a | FINDINGS(1) tangle 10.4 mm |
| `sdk_gesture_stopPalm` | 1,069.4 → 622.4 (1.72×) | 565.8 → 38.0 (14.9×) | n/a | CLEAN |
| `sdk_gesture_clap` | 13,365.8 → 8,790.0 (1.52×) | 4,499.4 → 62.8 (71.6×) | 190.0 → 164.7 (1.15×) | FINDINGS(1) tangle 18.9 mm |
| `sdk_walk_2m` | 184.3 → 126.8 (1.45×) | 54.7 → 0.1 (547×) | 61.1 → 55.2 (1.11×) | CLEAN |
| `sdk_run` | 155.5 → 95.1 (1.64×, < 100 ms) | 98.4 → 37.2 (2.65×) | n/a | CLEAN |
| `sdk_handshake_pair` | 329.8 → 310.5 (1.06×) | n/a | 8.5 → 5.0 (1.71×) | CLEAN |
| `sdk_compose` | 2,007.7 → 2,008.5 (1.00×) | 864.9 → 954.8 (48% share) | 81.7 → 61.4 (1.33×) | CLEAN |
| `sdk_sidePlank_R1` | 3,433.2 → 3,030.8 (1.13×) | n/a | 181.9 → 165.4 (1.10×) | pre-`brace` |
| `sdk_pushUp_W1` | 2,596.7 → 2,778.0 (0.93×) | n/a | n/a | pre-`brace`; `half5` gone, QP/LM +235–340 ms |

V8 discoveries routed from Batch A: (1) `createGjkSimplex` allocations plus `probeGjkExact`, `productGjkUpper`, `readShapePairContact` and `rotateVector` now dominate `gesture_clap` and `sdk_compose` (addressed in `engine` Round 4 `f0dc55ec0e`); (2) `refine`, `unionArcs`, `runScore` and `composeAndScoreIntoSlot` still execute during `time(t)` on `sidePlank` and `carry_walk` (routed to `limbs`/`timing`).

### Uncontended quiet-CPU Batch B composite takes (`6e5eef9ea8` vs `22f5fc378e` vs `147bc52444`)

Measured by `verification` with 0 concurrent processes (`start = 0, end = 0`) using matched in-memory bundles (`147bc52444` includes `e63934a13f` body setup and predates `engine` Round 4 `f0dc55ec0e` plus final `brace`/`limbs`/`timing` commits). Warmed JIT; body setup (`m-average`, 1 warm + 3 runs median): `6e5eef9ea8` 115.7 ms → `22f5fc378e` 124.8 ms → `147bc52444` 87.7 ms (1.42× vs Pass 1, < 100 ms).

| Composite take (frames) | `6e5eef9ea8` prep (samp) | `22f5fc378e` prep (samp) | `147bc52444` prep (samp, ms/f) | vs prod / vs pass1 |
| --- | ---: | ---: | ---: | ---: |
| `mat-work:2` (606 f) | 55.56 s (2,391 ms) | 16.64 s (2,443 ms) | 13.40 s (2,249 ms, 3.71 ms/f) | 4.15× / 1.24× |
| `charades:0` (291 f) | 13.85 s (619 ms) | 14.07 s (592 ms) | 9.04 s (604 ms, 2.08 ms/f) | 1.53× / 1.56× |
| `talking-hands:0` (363 f) | 21.35 s (681 ms) | 20.91 s (774 ms) | 14.16 s (848 ms, 2.34 ms/f) | 1.51× / 1.48× |
| `rehearsing-reactions:0` (387 f) | 22.49 s (562 ms) | 22.78 s (536 ms) | 18.56 s (582 ms, 1.50 ms/f) | 1.21× / 1.23× |
| `street-corner:0` (414 f) | 18.06 s (1,914 ms) | 16.68 s (1,769 ms) | 15.81 s (1,770 ms, 4.27 ms/f) | 1.14× / 1.05× |
| `driving-a-screw:0` (127 f) | 21.40 s (600 ms) | 20.93 s (698 ms) | 19.08 s (573 ms, 4.52 ms/f) | 1.12× / 1.10× |
| `powder-room:0` (346 f) | 14.10 s (297 ms) | 13.60 s (263 ms) | 16.85 s (273 ms, 0.79 ms/f) | 0.84× / 0.81× (reg) |
| `wine-toast:2` (89 f) | 50.67 s (79 ms) | 29.64 s (47 ms) | 50.50 s (56 ms, 0.63 ms/f) | 1.00× / 0.59× (reg) |
| `a-bicycle-ride:2` (426 f) | 57.16 s (390 ms) | 35.33 s (375 ms) | refused (46.23 s) | reg (`bikeTransfer#1` leg-arm 90.8 mm) |
| `victory-lap:1` | error (41.90 s) | refused (104.83 s) | refused (80.05 s) | `w3.firmPress#1` thumb in upperArm |

12-category self V8 breakdown on `147bc52444` (ex-inspector, `keepNames: false`, pre-`f0dc55ec0e` and pre-`brace`/`limbs`/`timing` final commits):

| Composite take (active ms) | Top exclusive categories and hottest functions |
| --- | --- |
| `mat-work:2` (16,661 ms) | `1_setupInit` 5,046 ms; `3_wholeBodyFit` 4,018 ms (`solveDirection` 1,034 ms, `factorHumanQuadraticBand` 437 ms); `8_collisionClearance` 2,790 ms (`audit-tangle/prepareArm:scoreDirection` 803 ms); `11_allocGC` 1,334 ms; `4_localIK` 1,176 ms; `2_placement` 850 ms; `7_fkTransforms` 766 ms |
| `wine-toast:2` (58,003 ms) | `1_setupInit` 22,828 ms; `8_collisionClearance`+projection 22,504 ms (`composeAndScoreIntoSlot` 4,155 ms, `motion-distal-twist/prepareSolveProjection` 3,480 ms, `prepareBilinearBox` 3,416 ms, `runScore` 3,005 ms); `2_placement` 3,874 ms; `7_fkTransforms` 3,265 ms; `11_allocGC` 2,465 ms; `4_localIK` 2,370 ms |
| `talking-hands:0` (16,486 ms) | `1_setupInit` 6,388 ms; `8_collisionClearance` 5,551 ms (`prepareReadPhysicalHullFacesPoint` 1,174 ms, `prepareSolveHullSegment` 999 ms, `readShapePairContact` 381 ms); `11_allocGC` 1,435 ms; `4_localIK` 902 ms; `7_fkTransforms` 768 ms (`rotateVector` 409 ms); `2_placement` 721 ms |
| `street-corner:0` (17,754 ms) | `1_setupInit` 7,825 ms; `8_collisionClearance` 4,403 ms (`prepareReadPhysicalHullFacesPoint` 588 ms, `prepareSolveHullSegment` 511 ms, `audit-tangle/prepareArm:scoreDirection` 426 ms, `readShapePairContact` 242 ms); `11_allocGC` 1,701 ms; `2_placement` 1,209 ms; `4_localIK` 1,142 ms; `7_fkTransforms` 818 ms |

Per the 02:55 KST user order (`workflow.md`), no further benchmarks will run until all five implementation owners complete their full second-pass scope for one final matched verification round.

### Entity and legged matched single-worker comparison (`a8773cb19c` vs `50d934a51f`)

Measured by `entities` with `--maxWorkers=1 --no-file-parallelism` across Batches 1–3 (`5677fc9b48`, `74e357250b`, `50d934a51f`, 0 type errors, all targeted suites green):

| Suite or micro-benchmark | `a8773cb19c` ms | `50d934a51f` ms | Delta / verification |
| --- | ---: | ---: | --- |
| `packages/motions` `move.test.ts` (7/7) | 29,687 | 9,086 | -69.4% (3.27×); `vclose <= 1e-7`, `qclose <= 1e-12`, `slip/height/turn <= 1e-9` |
| `packages/motions` `sit.test.ts` (1/1) | 200 | 123 | -38.5% |
| `Legged.move` 3 m flat ground (warm in-memory) | 58.0 | 35.5 | -38.8%; full warm `AutoMovieMotionLegged.imprint` path ~90.9 ms (< 100 ms; 210 ms CI) |
| `packages/archetypes` `rideQuadruped.test.ts` | 4,192 | 2,290 | -45.4% (1.83×); 1,441 canter samples 2,729 → 1,512 ms (~1.05 ms/sample); `tryFit` -82.1% |
| `packages/archetypes` `createThrowingCircleArchetype.test.ts` | 3,744 | 1,845 | -50.7% |
| `packages/archetypes` `createPourVesselArchetype.test.ts` | 1,713 | 1,202 | -29.8% |
| `packages/archetypes` `layEquineTack.test.ts` | 1,348 | 1,148 | -14.8% |
| `packages/archetypes` `planQuadrupedRestArchetype.test.ts` | 369 | 310 | -16.0% |
| `packages/archetypes` `planEquineFlight.test.ts` | 1,250 | 1,089 | -12.9% |
| `packages/archetypes` `prepareQuadrupedRidePose.test.ts` (25/25) | 2,242 | 1,987 | -11.4% across all 8 quadruped species |

## Uncontended quiet-CPU first-pass rebaseline (`6e5eef9ea8` vs `22f5fc378e`)

Measured by `verification` during the quiet window 2026-12-13 16:40Z–16:56Z (0 concurrent Node, Vitest or esbuild processes) using matched in-memory bundles (`git archive` + esbuild), alternating base/current order, one warm-up plus repeated trials, recording medians and worst-case maxima. Single actions are strictly separated from SDK full performances; composite takes will be added as Part 2 completes.

### Body setup (`m-average`)

- `6e5eef9ea8`: 427.0 ms → `22f5fc378e`: 432.0 ms (0.99×).

### Single actions (direct law calls)

| Action | n | `6e5eef9ea8` med (max) ms | `22f5fc378e` med (max) ms | Speedup |
| --- | ---: | ---: | ---: | ---: |
| `sidePlank` (left, 2 s) | 3 | 17,217.62 (17,239.25) | 3,365.92 (3,510.41) | 5.12× |
| `sidePlank` (right, 1 s) | 3 | 17,334.38 (17,446.85) | 3,458.77 (3,634.67) | 5.01× |
| `pushUp` (wide, count 2) | 3 | 9,776.59 (9,933.23) | 3,180.60 (3,243.85) | 3.07× |
| `pushUp` (wide, count 1) | 3 | 9,948.87 (9,956.50) | 3,065.52 (3,101.24) | 3.25× |
| `walk_2m` | 5 | 69.99 (81.76) | 73.60 (86.61) | 0.95× (< 100 ms) |
| `gesture_palms` | 5 | 1,160.10 (1,310.08) | 1,178.64 (1,364.15) | 0.98× |
| `gesture_stopPalm` | 5 | 659.44 (771.47) | 631.53 (685.38) | 1.04× |
| `gesture_clap` | 3 | 11,525.34 (11,999.10) | 11,445.77 (11,591.91) | 1.01× |
| `kick_front` | 5 | 57.23 (61.21) | 57.53 (58.52) | 0.99× (< 100 ms) |
| `crawlDown` | 5 | 482.28 (548.75) | 480.21 (522.31) | 1.00× |

### SDK full performances and 300 `time(t)` reads

Every SDK case recorded 0 errors on both revisions and exact 0.0 order-independence delta (`orderDiff = 0.0e+0`) across forward, reverse and shuffled reads.

| SDK case | n | Prep `6e5eef9ea8` med (max) ms | Prep `22f5fc378e` med (max) ms | Speedup | 300 shuffled reads `base → curr` (fwd / rev) ms |
| --- | ---: | ---: | ---: | ---: | --- |
| `sdk_sidePlank_R1` | 2 | 35,244.4 | 3,874.6 | 9.10× | 297.2 → 233.7 (235.7 / 210.5) |
| `sdk_pushUp_W1` | 2 | 19,217.6 | 3,457.7 | 5.56× | 269.6 → 237.8 (215.0 / 204.7) |
| `sdk_walk_2m` | 5 | 137.4 | 79.8 (88.3) | 1.72× | 31.5 → 22.5 (25.4 / 29.4) |
| `sdk_reach_pickUp` | 5 | 2,103.7 (2,154.2) | 1,942.7 (2,170.0) | 1.08× | 17.8 → 17.6 (18.3 / 20.4) |
| `sdk_handshake_pair` | 5 | 461.3 (562.6) | 432.2 (511.7) | 1.07× | 9.5 → 9.5 (10.8 / 18.1) |
| `sdk_carry_walk` | 3 | 2,374.5 (2,486.3) | 2,253.8 (2,348.1) | 1.05× | 185.6 → 189.2 (169.0 / 163.5) |
| `sdk_run` | 5 | 239.3 (256.8) | 183.4 (212.0) | 1.31× | 58.5 → 59.3 (55.2 / 51.5) |
| `sdk_compose` | 3 | 2,726.4 (2,871.3) | 2,713.7 (2,823.7) | 1.00× | 63.8 → 63.7 (54.6 / 57.1) |

### Placement vs settlement split (1 warm run, `6e5eef9ea8` → `22f5fc378e`)

| SDK case | `6e5eef9ea8` place / settle ms | `22f5fc378e` place / settle ms | Observation |
| --- | ---: | ---: | --- |
| `sdk_sidePlank_R1` | 18,250.4 / 17,375.4 | 4,001.6 / 173.24 | 100× settlement drop; placement still 4.0 s |
| `sdk_pushUp_W1` | 9,690.0 / 10,208.7 | 3,070.6 / 93.20 | 110× settlement drop; placement still 3.1 s |
| `sdk_walk_2m` | 146.8 / 92.33 | 142.8 / 4.89 | 19× settlement drop |
| `sdk_reach_pickUp` | 1,324.4 / 1,135.4 | 1,297.9 / 1,003.87 | 44% of total remains in settlement |
| `sdk_handshake_pair` | 449.3 / 70.75 | 448.1 / 70.79 | Flat across both stages |
| `sdk_carry_walk` | 1,150.6 / 1,053.2 | 1,129.2 / 980.90 | 46% of total remains in settlement |
| `sdk_run` | 147.9 / 123.5 | 158.8 / 65.40 | 1.89× settlement drop |
| `sdk_compose` | 1,745.2 / 1,200.2 | 1,750.7 / 1,336.35 | 43% in settlement; grew slightly |

### 12-category exclusive V8 breakdown on `22f5fc378e`

`node:inspector:post` time is subtracted from `11_allocGC` and active totals. Note that esbuild `keepNames: true` amplifies closure-instantiation cost via `__name`, which reflects real hot-loop closure allocation.

| Workload (wall / active ex-inspector ms, heap delta) | Top exclusive categories and hottest functions |
| --- | --- |
| `single:sidePlank_L2` (4,262.5 / 4,263.4 ms, +187 MB) | `3_wholeBodyFit` 2,221.8 ms (52.1%: `solveDirection` 504 ms, `prepareHumanQuadraticInteriorRun` 344 ms, `prepareHumanBodyFitMerit` 171 ms); `8_collisionClearance` 1,095.7 ms (25.7%: `preparePhysicalShapeBoundsFromFrame:half5` 237 ms); `11_allocGC` 509.4 ms (11.9%: GC 161 ms); `6_retriesRecovery` 342.1 ms (8.0%: `prepareDescendDigitTasks:linearized` 163 ms); `7_fkTransforms` 76.2 ms (1.8%) |
| `single:pushUp_W2` (3,417.1 / 3,418.2 ms, +94 MB) | `3_wholeBodyFit` 2,021.1 ms (59.1%: `solveDirection` 611 ms, `solveScaled` 282 ms, `prepareHumanQuadraticInteriorRows` 239 ms, `factorHumanQuadraticBand` 185 ms); `8_collisionClearance` 730.5 ms (21.4%: `half5` 138 ms); `11_allocGC` 487.9 ms (14.3%); `6_retriesRecovery` 115.4 ms (3.4%); `7_fkTransforms` 52.8 ms (1.5%) |
| `single:gesture_clap` (13,274.2 / 13,275.4 ms, +38 MB) | `8_collisionClearance` 7,486.4 ms (56.4%, incl 12,407 ms: `prepareSolveHullSegment` 1,091 ms, `prepareReadPhysicalHullFacesPoint` 690 ms); `11_allocGC` 5,073.3 ms (38.2%: `set natives` 1,060 ms, `__name` 899 ms, GC 865 ms); `7_fkTransforms` 515.8 ms (3.9%); `4_localIK` 188.8 ms (1.4%, incl 12,344 ms) |
| `single:gesture_stopPalm` (903.9 / 904.9 ms, +25 MB) | `8_collisionClearance` 611.4 ms (67.6%: `prepareSolveHullSegment` 34 ms, `prepareEmbedded` 30 ms, `prepareLinks` 28 ms); `11_allocGC` 224.2 ms (24.8%: GC 67 ms, `set Navigator` 59 ms, `__name` 30 ms); `7_fkTransforms` 36.9 ms (4.1%); `4_localIK` 24.3 ms (2.7%, incl 806 ms) |
| `sdk:reach_pickUp` (2,662.1 / 2,663.3 ms) | `8_collisionClearance`+projection 1,427.6 ms (53.6%: `prepareJointProjectionScores:composeAndScoreIntoSlot` 66 ms, `prepareBilinearBox` 58 ms); `11_allocGC` 1,081.9 ms (40.6%: `set Navigator` 300 ms, `__name` 182 ms, GC 100 ms); `7_fkTransforms` 120.1 ms (4.5%); `5_targetSearch` 13.6 ms (incl 2,516 ms); `6_retriesRecovery` 6.6 ms (incl 1,386 ms) |
| `sdk:carry_walk` (2,863.4 / 2,864.7 ms, +120 MB) | `8_collisionClearance`+projection 1,371.6 ms (47.9%: `prepareHumanArmOvershoot:along3` 79 ms, `prepareSolveProjection` 63 ms); `11_allocGC` 1,320.2 ms (46.1%: `set Navigator` 359 ms, `__name` 213 ms, GC 112 ms); `7_fkTransforms` 134.3 ms (4.7%); `5_targetSearch` 12.5 ms (incl 2,430 ms); `6_retriesRecovery` 8.7 ms (incl 1,400 ms) |
| `sdk:compose` (3,030.1 / 3,031.1 ms, +275 MB) | `8_collisionClearance` 1,773.8 ms (58.5%: `prepareSolveHullSegment` 90 ms, `prepareReadPhysicalHullFacesPoint` 82 ms); `11_allocGC` 1,062.9 ms (35.1%: `set Navigator` 236 ms, GC 223 ms, `__name` 191 ms); `7_fkTransforms` 107.7 ms (3.6%); `4_localIK` 42.2 ms (incl 2,276 ms); `6_retriesRecovery` 11.8 ms (incl 2,542 ms) |
| `12_timeEval` 300 reads `sdk:sidePlank_R1` (245.0 / 247 ms) | `8_collisionClearance` 177.2 ms (71.8%: `prepareLowestFromShapeFrame.ts`); `11_allocGC` 47.0 ms (19.0%); `7_fkTransforms` 11.8 ms (4.8%); `6_retriesRecovery` 5.8 ms |
| `12_timeEval` 300 reads `sdk:pushUp_W1` (303.9 / 306 ms) | `8_collisionClearance` 189.0 ms (61.8%: `prepareLowestFromShapeFrame.ts`); `11_allocGC` 94.3 ms (30.8%); `7_fkTransforms` 16.4 ms (5.4%) |
| `12_timeEval` 300 reads `sdk:carry_walk` (250.6 / 252 ms) | `8_collisionClearance` 141.7 ms (56.2%); `11_allocGC` 91.7 ms (36.4%); `7_fkTransforms` 14.7 ms (5.8%) |
| `12_timeEval` 300 reads `sdk:compose` (85.8 / 87 ms) | `8_collisionClearance` 53.7 ms (61.7%: `compose-human-segment/prepareDisplay.ts`); `11_allocGC` 24.9 ms (28.6%); `7_fkTransforms` 3.3 ms |

### Full public primitive and template coverage audit (`49131861870`, beyond the 14 candidates)

Static inventory of public callables at current head: `packages/engine/src/motion` (230), `packages/motions/src/authoring` (292), `packages/motions/src/{entity,legged}` (33: 25 entity, 8 legged), `packages/motions/src/<human templates>` across 29 domain folders excluding `internal` (589), and `gallery/src` (133 files).

Cross-referencing all 1,030 profile rows of `49131861870` (594 timed) isolates every successful path above 100 ms:

| Row class | Total / timed / refused | > 100 ms / > 500 ms / > 1 s / > 5 s | Notable outliers beyond mat/plank |
| --- | ---: | ---: | --- |
| `trial` | 144 / 131 / 13 | 97 / 53 / 28 / 2 | `trial:crawl` 15.60 s (5.50 ms/f sample), `trial:gestureClap` 9.25 s, `trial:ballSport` 4.82 s, `trial:checkPhone` 3.48 s, `trial:mountainClimber` 2.47 s, `trial:sunSalutation` 2.05 s, `trial:gestureRubHands` 2.04 s, `trial:blowNose` 2.03 s, `trial:bearCrawl` 2.01 s (4.22 ms/f sample), `trial:applyCream` 1.75 s, `trial:volleyDig` 1.58 s, `trial:volleySet` 1.51 s, `trial:countTwo..Five` 1.01–1.45 s, `trial:aSkip` 1.38 s, `trial:airQuotes` 1.34 s, `trial:gestureStopPalm` 1.25 s, `trial:applyLipstick` 1.21 s, `trial:kneelSit` 1.16 s, `trial:fanSelf` 1.08 s, `trial:crossedFingers` 1.05 s, `trial:gestureCheer` 1.02 s |
| `fixture` | 104 / 79 / 25 | 45 / 16 / 10 / 1 | `fixture:holdHandles` 5.31 s (slow), `fixture:cry` 3.70 s, `fixture:whisper` 2.82 s, `fixture:climbLadderAccess` 2.28 s (369 ms sample), `fixture:rise` 1.47 s, `fixture:shift` 1.15 s, `fixture:crawlDown` 1.13 s (6.26 ms/f sample), `fixture:seatedHeelBounce` 1.12 s, `fixture:dropObject` 1.11 s, `fixture:seatedTransitionsSit` 1.08 s |
| `human` | 64 / 41 / 23 | 14 / 5 / 4 / 0 | `human:monkeyTraverse` 3.35 s, `human:unicycle` 1.96 s, `human:separatingZip` 1.44 s, `human:rideElephant` 1.37 s, `human:holdInfant` 0.75 s |
| `entity` | 37 / 37 / 0 | 4 / 1 / 0 / 0 | `AutoMovieMotionProp.goals` 0.85 s, `AutoMovieMotionLegged.imprint` 0.21 s, `AutoMovieMotionProp.toppled` 0.18 s, `AutoMovieMotionProp.bake` 0.13 s |
| `scene` | 670 / 306 / 333 (25 timeout) | 260 / n/a / 216 / 89 | Worst per-frame sampling: `mat-work:0` 3.95 ms/f (2.39 s), `mat-work:1` 3.52 ms/f (2.13 s), `street-corner:0` 2.88 ms/f (1.19 s) |

Static template-to-primitive waste sites identified by `verification`: nine `prior(t)`/`base.posture(t)`/`source.posture(t)` recomputation sites (`human-gesture/gesturePlanned.ts` 3×, `gesture-vocabulary/phrases/gesture-hands/planned.ts`, `apparel/hands/prepareHumanMaterialThread.ts`, `prepareHumanThreadSleeve.ts`, `footwear/prepareWardrobeFoot.ts`, `striking-blade/planStrikingBlade.ts`, `arm-pose-planning/motionHumanArmPlannedSolve.ts`, `object-affordances/operation/operateCorrection.ts`, `surface-glide/planSnowGlide.ts`), plus per-sample elbow-swivel search in `prepareCrawlPalms.ts:90` causing 4.22–6.26 ms/f crawl sampling and `trial:crawl`'s 15.60 s preparation.

## PR #5016 checkpoint (historical December 13 probes)

[6e5eef9ea8](https://github.com/samchon/automovie/commit/6e5eef9ea8) is the source checkpoint for the [new plan](plan.md). No matched before-and-after CI run for that checkpoint is established here. Keep three kinds of evidence separate.

| Scope | Preparation | Sampling | What the comparison supports |
| --- | ---: | ---: | --- |
| [CI 49112399601](https://github.com/samchon/automovie/actions/runs/49112399601), merge `de441078d0`, 396 completed takes | 1,664.16 s | 73.26 s | Preparation took longer in 387 takes. The sampling column includes some reader setup. |
| Same CI, four mat-work takes | 187.78 s | See [timed rows](../performance/motion-cost-plan.md) | The whole scene includes several actions. Attribute time once per take. |
| [Local profile](../performance/motion-cost-candidates.md), `151f8acecb` with concurrent edits, left side plank and wide push-ups | 20.83 s and 10.16 s | 112.06 ms and 84.89 ms for the first 121 reads | Preparation invoked 29 and 23 whole-body minimizations. Another probe recorded none during 242 playback reads per action. |

The [combined artifact](https://github.com/samchon/automovie/actions/runs/49112399601/artifacts/16676281200) contains 357 measured, 39 slow, 396 refused, 21 timed out and 224 missing rows. Stage timings cover only the first two groups. The report failed. Keep elapsed time to failure separate from solver time. Missing rows have no measured duration.

## Support experiments on December 13

On a shared Windows host with Node 24.18.0, bundle the motion sources in memory with esbuild, construct one `m-average` fixture and use a fresh action context per action. Pass a context with `{side: "left", hold: 2}` to `AutoMovieMotionHumanMat.sidePlank`, then a context with `{variant: "wide", count: 2}` to `AutoMovieMotionHumanMat.pushUp`. Exclude fixture creation and evaluator binding. Read the plan at seconds `i / 12` for i from 0 through 120 and sum root heights. The following single observations used changing working trees. Times are milliseconds.

| Local observation, KST | Plank preparation | Plank reads | Push-up preparation | Push-up reads |
| --- | ---: | ---: | ---: | ---: |
| 22:07–22:08 before the support residual change, base `c3a8531bf5` | 20,726 | 101 | 10,256 | 71 |
| 22:12–22:13 with changes committed as `5f2b0e5989` | 17,615 | 99 | 8,538 | 67 |
| 22:23 in-memory toe pad experiment, including trace output | 12,435 | 88 | 5,830 | 37 |
| 22:26–22:27 working tree before `6e5eef9ea8`, including heel path changes | 17,882 | 100 | 10,159 | 62 |

The first two observations had matching root-height sums of 28.43399 and 29.63813. The last two differed from those and each other. A matching sum alone cannot establish equivalent poses. The last run also used a different bundle with test modules. Repeat with a fixed harness, separate the pad and heel changes and compare the original target schedule, pose, floor gap and clearance over the whole action. Do not extrapolate the fastest observation to the checkpoint.

The 22:15 diagnostic trace on `9dc346ed4b` found 8,156 signed residual reads in one failed side plank recovery at `lift3Via2`. A later probe found a toe pad about 1.14 mm below the floor while the lowest rigid toe witness lay about 0.25 mm above it at one push-up key. Check that the goal and the floor reader agree on the material point before spending more iterations. At 22:19 the low-table scramble ended with the left ball at 0.424964 m against a 0.425 m top, yet the next gesture reported 12 mm of forearm overlap. Preserve the downstream check. In the 22:26–22:27 working tree, the standing lean reached the wall fixture but missed the counter by 128.0 mm. The brace-to-sit check recorded the spine overlapping the right forearm by 10.028 mm at 2.975 s at 240 Hz. These remain reproduction cases for the checkpoint.

## Matched local probes after the handoff

The Windows host ran Node 24.18.0. These probes use in-memory esbuild bundles and exclude compilation. They measure individual actions or isolated stages. None establishes a whole-take speedup.

### Support actions

The first support pass compared the sources at `041b1bd5c3` against a working tree based on `374d13ee55` with uncommitted changes. Both used the `m-average` body. The sample time includes copying the result of each read. Times are milliseconds.

| Action | Prepare before | Prepare after | 121 reads before | 121 reads after |
| --- | ---: | ---: | ---: | ---: |
| Side plank, left, hold 2 s | 15,778.47 | 4,825.99 | 109.84 | 98.78 |
| Wide push-up, count 2 | 9,482.66 | 3,456.17 | 53.43 | 72.85 |

For each action, the 121 poses at seconds `i / 12` matched their copies on reverse and shuffled reads, with the shuffle taking indices `(37 * i + 19) % 121`. That checks order independence. The push-up reads took longer. Both preparations remain above 100 ms.

### Rigid slider

At 00:09 KST on December 14 a paired probe used the shared tree at `08a4d99555` and swapped only the operation plan, lean and elbow preparation between `6e5eef9ea8` and `ee40061c64`. It used the rigid [affordance fixture](../../packages/motions/src/affordance/AutoMovieMotionHumanAffordance.test.ts), an `m-average` performer, 8° entry pitch and 0.04 m travel. The median of 19 alternating trials after three warm-ups moved from 121.269 to 121.957 ms for preparation. Shoulder-only pose reads fell from 22 to two, one for the elbow knots and one for the standing reach bounds.

The 121 root and trunk reads at shares `((37 * i + 19) % 121) / 120` took 1.9105 → 1.9169 ms in total, with no shoulder reads on either path. The first pose and summed root heights matched exactly. Fewer shoulder reads did not give a measurable elapsed gain here. The elbow search, full arm plan and live contacts still need separate attribution.

### SDK placement and settlement

At 00:03 KST on December 14 the SDK probe compared `041b1bd5c3` with the working tree based on `e6b794cc72`. Use a trained `m-average` performer and the seed `timing`. Each action made two callbacks. Read the bones at 300 permuted shares `(73 * i % 300) / 299`. The first pose replayed exactly after the reads. The table includes concurrent support changes, so only the settlement column isolates that stage. Times are milliseconds.

| SDK action | Total preparation | Placement | Settlement | 300 reads |
| --- | ---: | ---: | ---: | ---: |
| Side plank, right, hold 1 s | 34,386.40 → 4,937.12 | 17,698.31 → 4,726.58 | 16,508.11 → 0.89 | 207.24 → 225.05 |
| Wide push-up, count 1 | 17,995.47 → 3,380.94 | 8,435.88 → 3,285.86 | 9,491.80 → 0.50 | 131.08 → 189.39 |

The separate two-metre walk took 68.58 → 71.12 ms to place and 54.83 → 0.224 ms to settle. Thigh overlap at one second fell from 10.403 to 8.158 mm and remains a defect. The SDK run and composition modules passed the local probe. Their preparation times increased from 434 to 435 ms and 2,598 to 2,842 ms. Their 88 and 440 reads took 28 → 38 and 61 → 70 ms respectively.

### Relational goals and retargeted pins

The [engine change](https://github.com/samchon/automovie/commit/374d13ee55) passed 14 focused tests on December 13 at 23:35 KST. The comparison used the prior sources at `6e5eef9ea8` and a working tree based on `691393d415` with the engine edits. These are medians in milliseconds from seven alternating runs after two warm-ups on a shared machine.

| Probe | Bind before → after | Work before → after | Repeated work and accuracy |
| --- | ---: | ---: | --- |
| Seven bones, 61 keys at 30 Hz, 122 displaced bilateral pins | 0.091 → 1.187 | 57.456 → 31.629 for key correction | Binding read the rest rig 14 → 116 times. The correction pass made 5,124 → 0 rest reads. Maximum residual stayed at 2.297 × 10⁻¹⁶ m. The pass prepares keys and has no playback reader. |
| Frozen stickman target, 24 shuffled active reads | 0.019 → 0.032 | 30.705 → 23.983 for all reads | Target calls moved from playback to binding, one call in total. All 24 active fits remained. Maximum residual was 2.715 × 10⁻⁵ m. |
| Tracked target, same reads | 0.0069 → 0.0066 | 24.523 → 24.677 for all reads | The target still needed 24 calls. Maximum residual was 8.879 × 10⁻⁵ m. |

## Historical December 10 measurements

The following record predates the checkpoint. Item numbers refer to the [archived solver plan](https://github.com/samchon/automovie/blob/6e5eef9ea8/.wiki/optimization/plan.md). Use [remaining work](remaining.md) for current decisions.

Measured on `campaign/performance` head `f461907fdd` (post-#5004 `8e799e6ca2`) on 2026-12-10 01:54 to 01:58 +09:00 (`machine-lock.md` slot closed at 01:58). Environment: Windows desktop, Node `v22.21.0`, Vitest `5.1.2`, 17.94 GB free RAM of 31.2 GB, no active `ttsc` watch or concurrent heavy processes.

## Command

Run from `packages/motions` in one single-worker sequential pass to amortize Vite transform/import and avoid cross-file contention:

```powershell
pnpm exec vitest run --reporter=verbose --maxWorkers=1 --no-file-parallelism --testTimeout=60000 --hookTimeout=60000 src/internal/sprint-start/prepareSprintStart.test.ts src/internal/body-fit/prepareHumanBodyFitFit.test.ts src/internal/body-fit/fitAuthoredHumanPose.test.ts src/internal/everyday/everydayBrace.test.ts src/internal/arm-trajectory/solver/prepareHumanArmTrajectoryQuadratic.test.ts src/internal/everyday/everydayGesture.test.ts
```

Summary: 6 test files passed, 28 tests passed, total duration 222.63 s (tests 64 %, 141.73 s sum; transform 27 %; import 10 %).

## Measured results vs pre-#5004 CI baseline

CI numbers come from [motion-baseline.md](../performance/motion-baseline.md) (run 48296022789, master `fea66c7d4a`, Ubuntu runner, includes file-level overhead). Local numbers are pure per-test worker execution times from Vitest verbose output; hardware differs, so treat cross-environment ratios as directional rather than controlled deltas.

| File / case | Pre-#5004 CI | Post-#5004 local | Call structure and per-call cost |
| --- | ---: | ---: | --- |
| `prepareSprintStart.test.ts` (3 tests) | 100.0 s | 70.29 s | Sum of 3 tests below |
| `prepareSprintStart` > `prepares the sprint set...` | n/a | 12,481 ms | 1 cold `humanFixtureBody` + 1 `prepareSprintStart` (includes cold rig/JIT warm-up) |
| `prepareSprintStart` > `refuses invalid set...` | n/a | 315 ms | 1 warm `humanFixtureBody` + 2 immediate parameter refusals |
| `prepareSprintStart` > `crouches in the runner's own seconds...` | 94.2 s | 57,492 ms | 1 body + 16 `prepareSprintStart` calls: 3,593 ms raw (3,574 ms net of 315 ms body) |
| `everydayBrace.test.ts` (6 tests) | 70.2 s | 37.25 s | `holds` 4,629 ms (1b+2), `set` 1,770 ms (1b+1), `replay` 3,548 ms (2b+2), `seed` 3,346 ms (2b+2), `char` 3,059 ms (1b+2), `scatter` 20,899 ms (12b+12, 1,742 ms/call incl. body) |
| `everydayGesture.test.ts` (4 tests) | 61.5 s | 31.51 s | `nod` 214 ms (1b+1 head-only), `replay` 3,726 ms (2b+2 `palmsUp`), `seed` 3,394 ms (2b+2), `scatter` 24,172 ms (12b+12, 2,014 ms/call incl. body) |
| `fitAuthoredHumanPose.test.ts` (4 tests) | n/a | 2.45 s | `soles/knee` 2 ms (fit ran in `describe` setup), `centre` 83 ms (1 feasible fit), `scatter/replay` 459 ms (7 feasible fits, ~66 ms/fit), `refuses` 1,908 ms (4 infeasible fits, ~477 ms/fit) |
| `prepareHumanBodyFitFit.test.ts` (9 tests) | n/a | 224 ms | No-target 3 ms, reachable 4-DOF 13 ms, infeasible 2 m 55 ms (4.2x), balance forms 124 ms (2 fits), 5 exterior/contact cases 5 to 8 ms |
| `prepareHumanArmTrajectoryQuadratic.test.ts` (2 tests) | n/a | 4 ms | Synthetic `n = 1` QP unit tests: 3 ms and 1 ms |

## Key findings and corrections to prior analysis

- Call-count correction: [prepareSprintStart.test.ts:77-81](../../packages/motions/src/internal/sprint-start/prepareSprintStart.test.ts) invokes `prepareSprintStart` 16 times (2 in `assert.equal`, 2 in `assert.notEqual`, 6 novice, 6 elite). Pre-#5004 CI mean was 5.89 s/prep; post-#5004 local mean is 3.57 s/prep net of body build.
- At `f461907fdd` `planSprintStart` also pushed both arms through `humanPlacedArm` with `humanArmPlannedTogether`, which `planHumanAction` routes through the two-arm trajectory solver (`planHumanArmTrajectory`). Since 6ee83dbbd5 the sprint start keys its arms with `AutoMovieMotionHumanReach.arm` instead, so the figures above predate that change.
- Arm-trajectory solver weight: standalone feasible body-fits measured tens of milliseconds (`prepareHumanBodyFitFit` 13 ms at 4 DOF; `fitAuthoredHumanPose` 66 to 83 ms whole-body), whereas two-arm planned actions without body-fit measured seconds per preparation (`everydayGesture` `palmsUp` roughly 1.7 to 1.8 s/prep net of `humanFixtureBody`, against 214 ms for head-only `nod` including body; `everydayBrace`, which plans both arms via `prepareBraceArms` in [prepareBrace.ts:69-72](../../packages/motions/src/internal/floor-support/bracing/prepareBrace.ts), roughly 1.4 to 1.5 s/prep net of body). `AutoMovieMotionHumanTouch.touch` took about 20 s per preparation (motion-combat, the grappling rows after 9e9668fa00), and gesture and brace plan both arms.
- Infeasible-solve burn confirmed post-#5004: `fitAuthoredHumanPose` infeasible fits averaged 477 ms vs 66 to 83 ms feasible (5.7x to 7.3x), and `prepareHumanBodyFitFit` infeasible 4-DOF fit took 55 ms vs 13 ms feasible (4.2x). These timings motivate profiling refusals. They cannot validate a stopping rule.
- Uncached fixture noise: [humanFixtureBody.ts:18-23](../../packages/motions/src/internal/test/motions/humanFixtureBody.ts) rebuilds the body and solves quiet stance on every call (roughly 214 to 315 ms warm). `everydayBrace` and `everydayGesture` variation tests call `humanFixtureBody` inside every loop iteration, adding roughly 2.6 to 3.8 s of fixture overhead to their 12-call scatter tests.

## Measurement caveats and what still needs in-process instrumentation

- Hardware mismatch: local Windows desktop vs CI Ubuntu runner prevents isolating the exact #5004 percentage delta without a post-#5004 CI `test-run.yml` comparison.
- No stage or iteration counts in this December 10 run: running unmodified tracked files gives only test-level wall times. An opt-in in-process profiler (Item 0) is still required to split `prepareSprintStart` across `sprintStartSetFit`, `planHumanArmTrajectory` and `prepareHumanPlan`, and per solver to record convexifications, trust-box solves per convexification, IP iterations per solve, exact evaluations, violation escalation sequences (to calibrate Item 1's 1-round vs 2-round stagnation gate and 0.98 ratio), and arm-solver sparsity pattern coincidence rate across convexifications (needed for Item 3's second half).
- Three pre-#5004 slowest failed CI cases (172.9 s, 136.2 s, 113.9 s in `motion-baseline.md`) were not run in this compact pass and still need post-#5004 measurement before claiming Item 1's wall-time impact.

## Remaining open optimization research threads (handover audit)

Compiled from [render-gpu-inventory.md](../performance/render-gpu-inventory.md), [render-findings.md](../performance/render-findings.md), [scaffold-cli-startup.md](../performance/scaffold-cli-startup.md), [motion-core.md](../architecture/motion-core.md), [motion-everyday-round1.md](../performance/motion-everyday-round1.md), and `.wiki/oss/*.md`:

- Arm solver pattern coincidence rate (Item 3, `plan.md`): frequency at which consecutive convexifications keep identical active-side sparsity in `prepareHumanArmTrajectoryQuadratic` is unmeasured; determines whether cross-convexification symbolic reuse pays off beyond q-only penalty updates.
- Body-fit trust box vs `NEAR` contact window ([motion-core.md:23](../architecture/motion-core.md)): scaling the box to radians-in-degrees (5.7) let a step jump past the 4 cm `NEAR` band (`HumanMountOnPlan` stirrup 6.6 mm inside arch); open question is per-variable box sizing from `NEAR` and lever arm, or widening `NEAR` with the box, alongside Item 7's 0.01 vs 0.1 box measurement.
- Lazy kernel preparation (`??=`) payoff ([motion-core.md:29-31](../architecture/motion-core.md), [precompute-sampling.md](../oss/precompute-sampling.md)): 40 remaining `motion-core` sites plus archetype producers violate prepare-then-sample, with no in-process microbenchmark yet isolating hoisted vs lazy cost.
- Finite-difference caller hotness (Item 4, `plan.md`): `prepareHumanArmReachAttitude` (`n = 2`) and `prepareReadHumanCarriedCouplingFit` (`n = 6`, hand-rolled central differences) have unmeasured share of real production prep time.
- Stance planner per-stance cost ([motion-everyday-round1.md:25-27](../performance/motion-everyday-round1.md)): `Mat.pushUp` (3.4 s/set) and `Mat.sidePlank` (8 s/side) are dominated by `Terrain.support` fitting `2N + 4` to `2N + 6` stances per set; per-stance fit cost has not been profiled in isolation.
- Render collision per-proxy cost ([render-findings.md](../performance/render-findings.md) F2): the duplicated proxy placement is one function, an existing pair is found by an integer key (0358d282ff), and the per-frame topology records, repeated witness proofs and per-call closures are gone. The broadphase tree is not the cost. At 20 actors observe costs about three times sync (render-perf's 12:16 profile). A paired benchmark on one machine at 20 actors measured sync p50 35.2 to 27.6 ms, observe p50 117.9 to 89.5 ms and CPU 18.2 to 15.6 s (#4981, commit 5da6fb72dd; [render-findings.md](../performance/render-findings.md) F2 holds the run); #4981's `bench-basketball` lives outside this checkout (#4850, #4985).
- Render clone exclusions ([render-findings.md](../performance/render-findings.md) F1): a clone resolves its recorded parts through `userData[RECORDED_PART]`. The in-repo `collision-sync` workload already includes the fix and has no measurement from before it, so the delta on #4981's `motion=82.71 ms/f` stays unmeasured. F5 is closed: exact contact is clear by render's contract, and `mountInspectorScene.test.ts` runs again.
- GPU offload ([render-gpu-inventory.md](../performance/render-gpu-inventory.md) rows 3 and 12) is closed. Cross-frame readback overlap is applied (#4982, F3): `campaign-cli-startup` drew 450 frames in 83.6 s (48447809859) against 121.4 s without it (48434399042), one run each. Contact-sheet assembly stays on the CPU: the capture host reads every still back to write it as a PNG, so a GPU reduction would add a draw and a readback per cell.
- CLI and packaging deltas pending green CI ([scaffold-cli-startup.md](../performance/scaffold-cli-startup.md)): lazy command imports and compile cache (`71b264b2fd`), Vite dev-server draw page (`bf0af0b92f`, #5039), ES-build dedup (`74670dcd0a`, `53be09d1be`, `c39a0df988`, #5026/#5040) all await a green `campaign-cli-startup` CI run (plus fixing the base-side `ERR_UNSUPPORTED_DIR_IMPORT` harness error); `interface`'s `default` flip and CommonJS-only SDK ES builds remain open under #5026.
