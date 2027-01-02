# src/services/AutoMovieKinematicsConditionJudging.ts#AutoMovieKinematicsConditionJudging.judge

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`judge` delegates to `judgeCondition` (`src/internal/condition-judging/judgeCondition.ts`), which builds an `IMeasureContext` and evaluates predicates through `judgePredicate`. It is generic over actions, bodies, and rigs, uses Geometry, Interface, and requested clearance queries only, and excludes mass, gravity, volume, and equilibrium work: `sourceMeasure` (`src/internal/motion-measuring/sourceMeasure.ts`) returns `sourceOpen` for `support`, `load`, and `volume` without invoking `prepareBearingMeasure`, `measureMassSupport`, or `sourceVolume`, and `placeFrame`/`resolveFrame` reject `mass` frames.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Sampling and bisection inspect only the requested interval and active predicate measures, performing zero mass, gravity, volume, equilibrium, or unrequested collision work.
- Direct calculation: Coordinate, distance, angle, direction, speed, travel, cover, comfort, effort, power, and slip measures are read directly from compiled curves and frames, while excluded `support`, `load`, and `volume` measures return `sourceOpen` immediately.
- Solving: Judging solves no free coordinates and starts zero dynamics simulations, zero physics fallbacks, and zero weighing.
- Decomposition: `judgePredicate` splits windows by predicate structure and source cuts, evaluating only affected subintervals and combining witnesses through `judgeLeaves`/`combineMisses`.
- Bounds: Binary search stops at the declared time tolerance; undecided or excluded measures are reported explicitly in findings without relaxing tolerances.
- Simplification: `costMeasure` orders cheaper measures first, and equal measure reads share per-call caches during one judgment.
- Approximation: Piecewise cubic and sampled measures are bounded conservatively or marked explicitly undecided; crossings refine to the declared time tolerance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`judge` creates a fresh measure context per call and keeps no cross-request state; inside it, `judgePredicate`/`judgeLeaves` reuse source readings and cut indices strictly for the judged interval. No external cache is consulted, and re-judging a changed motion or interval rebuilds its sources from the current inputs.

- satisfied: true
