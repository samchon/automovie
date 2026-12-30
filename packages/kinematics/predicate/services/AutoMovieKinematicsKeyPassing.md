# src/services/AutoMovieKinematicsKeyPassing.ts#AutoMovieKinematicsKeyPassing.rates

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Computes key-passing rates along a 1D signed scalar sequence subject to optional speed, acceleration, braking, and jerk limits, either for minimum time (`seconds === null`) or scaled to per-span time budgets (`src/internal/least-work/passKeys.ts`). Pure kinematic timing primitive independent of any rig, body, or action, with no motion-specific branches. Delegates jerk reach and jerk course bounds to `src/internal/path-timing/{jerkReach,jerkRamp,fastJerkCourse}.ts` and solves only 1D scalar braking-time roots for interior keys that cannot finish within their scaled budget. Verified across exact half-second braking ramps (both signs, forward and reverse), zero-jerk closed form, speed-capped finite-jerk, reversal/stated skips, linear `N = 16` vs `2N = 32` key scaling, and edit/restore parity in `src/services/AutoMovieKinematicsKeyPassing.test.ts` (earlier results across 935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Skips both forward/backward reaches and per-span time scaling for keys that are stated, at reversals, at endpoints, or when acceleration/braking limits are absent (`passes(key)`), and skips `leastEndRate` whenever `current >= most` or `atFloor <= budget` (`rates covers zero-jerk, speed-capped, reversal/stated skips, linear key scaling, and edit/restore parity` verifies linear read scaling for `N = 16` vs `2N = 32` stated keys and reversal zeroing, previously passed).
- Direct calculation: reviewed and applied. Solves the zero-jerk minimum time (`leastStraightSeconds`) and zero-jerk or speed-capped finite-jerk `leastEndRate` in closed form without invoking full path timing.
- Solving: reviewed and applied. Only runs a safeguarded 1D Newton/bisection solve (`solveJerkBrakeTime`, with exact-hit `lo = t; break;` and a quarter-interval shrinking guard `guard = (hi - lo) / 4` without an arbitrary 24-iteration cutoff) for uncapped finite-jerk spans whose budget requires raising an interior key rate above `current`; no simulation or multi-DOF search runs.
- Decomposition: reviewed and applied. Computes forward acceleration reach, backward braking reach, and per-span rate raises in linear sweeps over keys (`O(n)`).
- Bounds: reviewed and applied. Encloses each braking-time root in `[lo, hi]`, stops at `Math.max(hiInit * Number.EPSILON * 16, 0.25 * tolerance)`, and evaluates the final rate at `lo` so the resulting end rate stays at or above the exact least feasible rate; clamps all outputs to `[floor, most]`.
- Simplification: reviewed and applied. Uses closed-form formulas for zero-jerk and capped-jerk branches before falling back to safeguarded 1D Newton/bisection with analytic derivative `wayDeriv`, fixed the exact-hit bug (`lo = t; break;`) and removed the fixed 24-iteration cap in `src/internal/least-work/passKeys.ts`.
- Approximation: reviewed and not applicable. Exact closed-form kinematics and root-enclosed 1D solve within `tolerance`; no surrogate curve fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless pure function shared by timing bounds and base/path laying with no module-level cache or `WeakMap`, zero playback solves, linear `N = 16` vs `2N = 32` key scaling, and verified edit/restore parity (`AutoMovieKinematicsKeyPassing.test.ts`, previously passed).

- satisfied: true
