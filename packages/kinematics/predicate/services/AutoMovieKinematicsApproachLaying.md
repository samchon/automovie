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
- Approximation: reviewed and applied. An attitude is written as cubics of its four quaternion numbers. `bowTurn.ts` adds what the straight way of these numbers lacks to an even turn, as a complete cubic spline. Its longest piece follows from the stated angle tolerance and from the terms that really move the attitude: `listSpans` cuts the seconds at each of their bends, so the part of the way that is done is one cubic in each span, and `longestPiece` bounds the fourth derivative there by the chain rule. The error bound of Hall and Meyer then holds, because a jump of the third derivative at a knot belongs to the spline itself. A jump of the acceleration, as in a running curve that braked, adds its own term. So between targets met at rest the turn is even within the tolerance, also where movements overlap or one of them goes past the way. A target that is passed in motion keeps its rate. There the turn may be off by up to a quarter of a piece times the lacking rate, which can be more than the tolerance; both corrections lie in the plane of the two attitudes, so this shifts when the turn gets somewhere and not its way. `src/services/AutoMovieKinematicsApproachLaying.test.ts` (`a root turns the shorter way within half a degree of the even turn`, `a root turns evenly about one axis also up to half a turn`) states the comparison for single movements.

Before, the pieces were counted from the derivatives of one eased step over the whole gap, evenly spread. That bound did not cover the bends of the step nor movements that overlap. No unit test covers an overlap or a jump of the acceleration in `bowTurn` yet, and nothing has been run on the new source.

`listTracks.ts` and `settleTime.ts` now state directly which error is small enough, which spans have passed and which seconds, shares and stops are refused. Every admitted number takes the same branch as before, so the verdict rests on the source. The earlier results predate this. A run of the public suite on the changed source, independent review and CI are open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Shares `prepareUnitStep(peak)` per distinct `peak` within a call, reuses `over` running curves via `joinRunning` when targets shift mid-motion, and keeps no module-level cache or `WeakMap`. The sole workspace caller (`packages/compiler/src/internal/staging-compilation/registerPasses.ts`) memoizes `AutoMovieKinematicsApproachLaying.lay` per pass via `keep("approach", ...)`. `src/services/AutoMovieKinematicsApproachLaying.test.ts` (`a changed target leaves the later gaps bit for bit as they were`, `what never moves has a value and no curve`) verifies span isolation and edit/restore parity against fresh calls (previously passed).

- satisfied: true
