# src/services/AutoMovieKinematicsKeyPassing.ts#AutoMovieKinematicsKeyPassing.rates

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`rates` delegates to `passKeys` (`src/internal/least-work/passKeys.ts`), a general scalar key-rate calculator shared by timing bounds and key laying. It is action-, rig- and body-agnostic and performs no gravity, mass, equilibrium or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only the keys and their `ways`/limits are read; zero-length ways and keys without rates are handled without extra work, and no excluded physics runs.
- Direct calculation: Forward/backward sweeps use `jerkReach` and closed-form `leastStraightSeconds`/`fastJerkCourse`/`jerkRamp` where possible.
- Solving: Where stated seconds are tight, `leastEndRate` uses one safeguarded Newton solve per adjacent way, stopping at the stated time tolerance; no simulation or physics fallback exists.
- Decomposition: Ways between keys are independent once the end-rate share is found; forward and backward passes converge key rates, with `passes(key)` deciding which interior rates are free.
- Bounds: Rates respect stated speed, acceleration, braking and jerk limits; turning/rest keys have zero rate, and a key without time limit keeps the shortest-time bound.
- Simplification: `jerkReach` solves reach without full path timing, and closed-form straight cases avoid Newton iterations; shared `shares` avoid per-key re-solves.
- Approximation: Without jerk the time/rate laws are algebraic; with jerk, one adaptive formula/Newton refinement is bounded by `tolerance`, and infeasible seconds are reported rather than exceeding limits silently.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`rates` computes only from its arguments, keeps all sweeps/maps local, and lets both timing bounds and path laying call the same `passKeys` implementation so they cannot disagree. It holds no global or hidden cache.

- satisfied: true
