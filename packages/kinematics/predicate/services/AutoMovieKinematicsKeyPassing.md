# src/services/AutoMovieKinematicsKeyPassing.ts#AutoMovieKinematicsKeyPassing.rates

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Pure kinematic timing primitive independent of any rig, body, or action, with no motion-specific branches. Delegates jerk reach and jerk course bounds to `src/internal/path-timing/{jerkReach,jerkRamp,fastJerkCourse}.ts` and solves only 1D scalar braking-time roots for interior keys that cannot finish within their scaled budget.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Skips both forward/backward reaches and per-span time scaling for keys that are stated, at reversals, at endpoints, or when acceleration/braking limits are absent (`passes(key)`), and skips `leastEndRate` whenever `current >= most` or `atFloor <= budget`.
- Direct calculation: reviewed and applied. Solves the zero-jerk minimum time (`leastStraightSeconds`) and zero-jerk or speed-capped finite-jerk `leastEndRate` in closed form without invoking full path timing.
- Solving: reviewed and applied. Only runs a safeguarded 1D Newton/bisection solve for uncapped finite-jerk spans whose budget requires raising an interior key rate above `current`; no simulation or multi-DOF search runs.
- Decomposition: reviewed and applied. Computes forward acceleration reach, backward braking reach, and per-span rate raises in linear sweeps over keys (`O(n)`).
- Bounds: reviewed and applied. Encloses each braking-time root in `[lo, hi]`, stops at `Math.max(hiInit * Number.EPSILON * 16, 0.25 * tolerance)`, and evaluates the final rate at `lo` so the resulting end rate stays at or above the exact least feasible rate; clamps all outputs to `[floor, most]`.
- Simplification: reviewed and applied. Uses closed-form formulas for zero-jerk and capped-jerk branches before falling back to safeguarded 1D Newton/bisection with analytic derivative `wayDeriv`, fixed the exact-hit bug (`lo = t; break;`) and removed the fixed 24-iteration cap in `src/internal/least-work/passKeys.ts`.
- Approximation: reviewed and not applicable. Exact closed-form kinematics and root-enclosed 1D solve within `tolerance`; no surrogate curve fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Timing and movement laying share this rate calculation. Its result depends on the current key sequence and limits. It retains no state and does not run during playback.

- satisfied: true
