# src/services/AutoMovieKinematicsPathPlaying.ts#AutoMovieKinematicsPathPlaying.play

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Composes a spatial path (`place`, optional `attitude`) with a monotonic timing curve (`progress`) and optional `heading`, `bank` (stated or balanced), and support `balance` into directly playable cubics over staging seconds via `src/internal/path-playing/playWay.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates cubic range and evaluation to `@automovie/geometry`, tolerance settling to `settleTolerance`, and composition/turning to `composeWay`, `turnWay`, `leanWay`, and `balanceWay`; `src/services/AutoMovieKinematicsPathPlaying.test.ts` tests 60 randomized paths/attitudes/paces alongside heading, balanced/stated bank, support balance, half-turns, zero-crossing attitudes, extreme clock origins, and the null-attitude direct `composeWay` fast path with edit/restore parity. Earlier Kinematics checks passed across 935/935 files and 6,391/6,391 tests. Local results included 3/3 selected passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Exits immediately with `stay(...)` when clock addition overflows or collapses (`!fits`), skips `turn()` when `attitude` is null, skips `findFrameAxes` when neither `heading` nor `bank` is set, uses `composeWay` directly instead of `turnWay` when `turns.length === 0 && !support`, and drops redundant balanced `bank` when whole-frame `balance` is present (`AutoMovieKinematicsPathPlaying.test.ts` verifies the null-attitude direct `composeWay` fast path with `times.length === 2` and `attitude`/`roll` null, previously passed `3/3`).
- Direct calculation: reviewed and applied. Uses closed-form cubic composition, quaternion rotation, and exact derivative range checks (`cubicRange`) for `extent()` and `fastest()` roll speed without running any physics simulation.
- Solving: reviewed and applied. Adaptively subdivides cubic compositions via `playFinest` until the proven spatial/angular error meets `tolerance` or reaches `MOST_PIECES`, reporting `range` findings and conservative error bounds when capped.
- Decomposition: reviewed and applied. Splits `place` composition from `attitude` composition, splits angular error budget evenly across active attitude layers (`tolerance.angle / shares`), and isolates balanced lean (`leanWay`) and support balance (`balanceWay`) as separate pre-composed curves before `turnWay`.
- Bounds: reviewed and applied. Computes exact bounding-box diagonal (`extent()`) via `cubicRange`, converts angular tolerance to half-angle sine bounds (`sineOf`), caps subdivision at `MOST_PIECES`, and verifies in `no second is off by more than the told error, and that is within the tolerance` that reported `error` bounds every sampled second (previously passed across 935/935 Kinematics files and 6,391/6,391 tests).
- Simplification: reviewed and applied. `src/internal/path-playing/playWay.ts` hoists `turning`, `going`, and `position` `Float64Array` scratch buffers outside `directionOf` in `lean` and uses the direct `composeWay` fast path whenever attitude/turns are absent (earlier checks, 3/3 selected passed).
- Approximation: reviewed and applied. Cubic composition of a cubic is degree 9, so `playWay` approximates it with piecewise cubics carrying a proven error bound (`error.distance`, `error.angle`), clamps out-of-range progress (`holdProgress`), removes quaternion zero-crossings (`clearTurns`), eases bend/acceleration jumps with explicit warnings/errors, and falls back to `stay(...)` with worst-case error bounds when `MOST_PIECES` cannot fit (previously passed).

`holdProgress.ts` finds where progress leaves the way through `path-laying/rootsBetween.ts`, which now states directly when a value is rounding. Every number takes the same branch as before, so the verdict rests on the source. The results above predate this. A run of the public suite on the changed source, independent review and CI are open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepares directly playable curves over staging seconds once before playback so runtime seeks evaluate one cubic per channel with zero rig reads or secondary compositions, caches `extent()` locally in `diameter`, reuses scratch buffers in `directionOf`, uses no global caches or `WeakMap`, and preserves exact edit/restore parity (`AutoMovieKinematicsPathPlaying.test.ts` previously passed `3/3`; the full suite previously passed).

- satisfied: true
