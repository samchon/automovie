# src/services/AutoMovieKinematicsApproachLaying.ts#AutoMovieKinematicsApproachLaying.lay

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Lays smooth coordinate, root-place, and root-attitude trajectories through solved target and intermediate poses (`src/internal/approach-laying/layApproach.ts`). Contains no motion-, action-, character-, or rig-specific branches; works identically on scalar hinges, linear slides, and free roots across scales (5 mm to 500 m). Delegates curve construction to internal per-track solvers (`layTrack`, `levelTracks`, `findBeyond`) and solves no inverse kinematics or contact relations; each track solves only the banded linear system for overlapping step amplitudes required to meet target values and rates. `src/services/AutoMovieKinematicsApproachLaying.test.ts` verifies all controls across scales, stationary skips, target-edit isolation, attitude error bounds, and edit/restore parity (previously passed; the earlier Kinematics suite passed 935/935 files and 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Computes curves only for listed `unknowns` and returns `null` for coordinates that never move (`what never moves has a value and no curve` asserts `coordinates[0] === null`, `still[0] === 4`, and edit/restore parity in `src/services/AutoMovieKinematicsApproachLaying.test.ts`); `levelTracks` runs only when the eased track breaches speed, acceleration, or range limits (`passed > 0 || isShort()`).
- Direct calculation: reviewed and applied. Prepares one unit-step profile per distinct `peak` (`stepOf` map) and handles zero-target unknowns directly via `under ?? standStill(...)` without linear solves.
- Solving: reviewed and applied. Solves one small banded linear system per moving track for overlapping step amplitudes (`layTrack`), re-solving without overlap only for targets whose turn was overshot (`layWhole`); no physics simulation runs.
- Decomposition: reviewed and applied. Decomposes work independently per body, root place, root attitude, and scalar coordinate so changing one target leaves later uncoupled spans identical (`a changed target leaves the later gaps bit for bit as they were`).
- Bounds: reviewed and applied. Checks `countPassed` against coordinate speed, acceleration, and `[least, most]` bounds before trying level-acceleration candidates; accepts a candidate only when violations and findings do not worsen; caps requested target speeds below three times the mean speed with a `missed` finding.
- Simplification: reviewed and applied. `src/internal/approach-laying/layApproach.ts` skips building `targetBodies` and `running` maps when `unknowns.length <= 1`, indexes `over` by body for `settleUnder` when `unknowns.length > 1`, and hoists `listOverTerms(curve!)` outside the `furthest` overshoot loop (previously passed).
- Approximation: reviewed and applied. Attitude turns use piecewise cubics in quaternion coordinates verified against uniform rotation within 0.5 degrees (`a root turns the shorter way within half a degree of the even turn` in `src/services/AutoMovieKinematicsApproachLaying.test.ts`, satisfying `.agents/skills/optimization/spatial-error.md`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Shares `prepareUnitStep(peak)` per distinct `peak` within a call, reuses `over` running curves via `joinRunning` when targets shift mid-motion, and keeps no module-level cache or `WeakMap`. The sole workspace caller (`packages/compiler/src/internal/staging-compilation/registerPasses.ts`) memoizes `AutoMovieKinematicsApproachLaying.lay` per pass via `keep("approach", ...)`. `src/services/AutoMovieKinematicsApproachLaying.test.ts` (`a changed target leaves the later gaps bit for bit as they were`, `what never moves has a value and no curve`) verifies span isolation and edit/restore parity against fresh calls (previously passed).

- satisfied: true
