# src/services/AutoMovieKinematicsSolveOrder.ts#AutoMovieKinematicsSolveOrder.order

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`order` calls `prepareOrder(staging, reads, false)(props)` (`src/internal/solve-order/prepareOrder.ts`), splitting active geometric statements into independent solving components over arbitrary rigs and actions. Excluded mass and equilibrium coupling has been removed from `prepareOrder.ts`: `groupMasses` is removed, `masses` is always returned as `[]`, and `readRow` no longer unions carried body unknowns from `masses`, while `readSources`/`addFrameEnds`/`addMeasures` omit mass, support, and loose-simulation read sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Every active statement is placed once, ties and read edges are indexed once in `prepareOrder`, and zero mass, gravity, equilibrium, or loose-simulation coupling work runs.
- Direct calculation: Solving components are derived directly by graph and ring analysis (`findParts`, `findCarried`, `prepareLeaders`) without solving coordinates.
- Solving: Orders geometric solve components without evaluating coordinates, with zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Statements and geometric unknowns split into connected parts and rings; parts without shared unknowns are independent and ordered deterministically by statement number.
- Bounds: Every active statement belongs to one part or `given`, and every open unknown to at most one part; cyclic dependencies collapse cleanly into one part.
- Simplification: Leaders, ties, and carried relations are precomputed once per call; independent parts avoid coupled solves.
- Approximation: Exact graph decomposition; no numeric approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`order` disables leader caching (`cacheLeaders = false` in `prepareOrder`), computes freshly from the supplied `staging`, `reads`, `active`, `open`, and `rows` on every call, and retains zero state or cache across calls.

- satisfied: true
