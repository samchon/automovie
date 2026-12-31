# src/services/AutoMovieKinematicsStatementReads.ts#AutoMovieKinematicsStatementReads.find

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Statically analyzes an `IAutoMovieResolvedStaging` to compute each statement's read/movable unknowns (`statements`), inverted per-body/per-coordinate reader lists (`bodies`), root offsets (`roots`), and rig/statement ties (`ties`) via `src/internal/staging-reading/findReads.ts`. Contains no motion-, action-, character-, or rig-specific branches.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. The dependency pass omits common ancestor joints for an intra-body distance and omits movement for a pass meeting. It reads no pose or timestamp.
- Direct calculation: reviewed and applied. Uses static kinematic-tree ancestry walks (`prepareWays`) and solid-owner lookup (`prepareSolidOwners`) with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `find`.
- Decomposition: reviewed and applied. Prepares `roots`, `ways`, `wished`, and `ownersOf` once, then analyzes each statement independently and inverts the adjacency lists into typed `Int32Array`s.
- Bounds: reviewed and not applicable. Exact conservative static dependency over-approximation.
- Simplification: reviewed and applied. Prepares `ways`, `wished`, and `ownersOf` once across all statements, packs inverted reader lists into `Int32Array`, and `src/internal/staging-reading/findReads.ts` reuses one shared `empty = new Int32Array(0)` for unread coordinates.
- Approximation: reviewed and not applicable. Sound static dependency analysis.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepares `ways`, `wished`, and `ownersOf` once per `find` call, shares one empty `Int32Array(0)` for unread coordinates, feeds `AutoMovieKinematicsMotionDemand`, `AutoMovieKinematicsSolveOrder`, and `AutoMovieKinematicsStagingReporting` so downstream passes never recompute statement dependencies, and uses no global caches or `WeakMap`, requiring zero playback solves.

- satisfied: true
