# src/services/AutoMovieKinematicsStatementReads.ts#AutoMovieKinematicsStatementReads.find

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`find` delegates to `findReads` (`src/internal/staging-reading/findReads.ts`), which computes unknown numbers and per-statement geometric read sets through `numberUnknowns`, `prepareWays`, `prepareWishes`, `prepareSolidOwners`, and `readStatementUnknowns` across arbitrary rigs and actions. Excluded mass, support, and loose-simulation read sources have been removed: `addMeasures` (`src/internal/staging-reading/addMeasures.ts`) omits `addMassEnds` for `support`/`power`, and `addFrameEnds` (`src/internal/staging-reading/addFrameEnds.ts`) omits `addMassEnds` for `mass` frames and omits `loose.add` tracking.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: One pass over statements and geometric frames collects deduplicated read sets with zero mass, gravity, volume, equilibrium, or loose-simulation read work.
- Direct calculation: Unknowns and read lists are computed directly from rig trees, statement frames, sets, and geometric measures; no curve or pose is solved.
- Solving: No coordinate is solved, with zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Reads are separated by statement, root, coordinate, and tie list (`listTies`), and the reverse body index is built in one pass.
- Bounds: Only structural geometric inclusions apply; absent frames or unused bodies contribute no read.
- Simplification: Read sets are deduplicated through Sets and arrays and the reverse index is built in one pass over statements.
- Approximation: Exact structural dependency analysis; no numeric approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`find` is completely stateless per call, builds all read tables in one pass with zero retained cache, and agrees identically across repeated calls.

- satisfied: true
