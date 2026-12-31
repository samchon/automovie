# src/services/AutoMovieKinematicsValueOrder.ts#AutoMovieKinematicsValueOrder.order

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Orders kept-value statements (kept sites, directions, frames, and nested holds) by causal dependency and detects dependency conflicts and cycles (`src/internal/solve-order/orderValues.ts`), delegating strongly connected component condensation and cycle detection to `@automovie/geometry` (`AutoMovieGeometryDependency.prepare`). Contains no motion-, action-, character-, or rig-specific branches.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns zero steps immediately when a staging keeps no values.
- Direct calculation: reviewed and applied. Resolves value ordering and conflict diagnosis directly from declared statement intervals and read/write dependencies with zero pose solving or simulation.
- Solving: reviewed and not applicable. Zero iterative numerical solves or simulations run inside `order`.
- Decomposition: reviewed and applied. Delegates graph condensation and topological sorting to `@automovie/geometry` `AutoMovieGeometryDependency.prepare`, separating independent holds and nested branches cleanly.
- Bounds: reviewed and applied. Every cycle-breaking iteration strictly removes at least one latest conflicting edge/step, bounding iterations by the number of cycles/edges.
- Simplification: reviewed and applied. `src/internal/solve-order/orderValues.ts` precomputes the `nested` containment map once before the `for (;;)` loop, builds statement-indexed `owners` maps instead of O(steps^2) `steps.map -> steps.flatMap`, uses `membersOfRing = new Set(witness)` instead of linear `ring.includes(need)`, pushes into `groups` in place, and skips re-grouping when `without.size === 0`.
- Approximation: reviewed and not applicable. Exact dependency graph ordering and conflict reporting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `@automovie/geometry` `AutoMovieGeometryDependency.prepare` and precomputed `nested` containment per call with no global caches or `WeakMap`, requiring zero playback solves and preserving exact edit, restore, and fresh-call parity.

- satisfied: true
