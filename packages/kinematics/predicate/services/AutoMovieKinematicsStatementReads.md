# src/services/AutoMovieKinematicsStatementReads.ts#AutoMovieKinematicsStatementReads.find

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Statically analyzes an `IAutoMovieResolvedStaging` to compute each statement's read/movable unknowns (`statements`), inverted per-body/per-coordinate reader lists (`bodies`), root offsets (`roots`), and rig/statement ties (`ties`) via `src/internal/staging-reading/findReads.ts`. Contains no motion-, action-, character-, or rig-specific branches. `src/services/AutoMovieKinematicsStatementReads.test.ts` verifies chain ancestry, common-ancestor pruning for intra-body distances, solid meeting part filtering, common-mass reads, kept values, target-body read/move distinction, bidirectional index parity, and `N = 8` vs `2N = 16` linear statement scaling across `PERSON_LIFTS_STAGING`, `HORSE_TROTS_STAGING`, `EXCAVATOR_DIGS_STAGING`, and randomized rigs (`drawRig`) (full suite previously passed across 935/935 Kinematics files and 6,391/6,391 tests; updated controls previously passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Prunes common ancestor joints above both frames of an intra-body distance (`two frames of one body leave out what carries both`), skips non-moving `pass` meetings (`assert.deepEqual(moves("pass", null), [])`), runs once per staging without evaluating any pose or timestamp, and scales strictly linearly in statement reads (`large.stmtReads === 2 * small.stmtReads` for `N = 8, 16` in `AutoMovieKinematicsStatementReads.test.ts`, previously passed).
- Direct calculation: reviewed and applied. Uses static kinematic-tree ancestry walks (`prepareWays`) and solid-owner lookup (`prepareSolidOwners`) with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `find`.
- Decomposition: reviewed and applied. Prepares `roots`, `ways`, `wished`, and `ownersOf` once, then analyzes each statement independently and inverts the adjacency lists into typed `Int32Array`s.
- Bounds: reviewed and not applicable. Exact conservative static dependency over-approximation.
- Simplification: reviewed and applied. Prepares `ways`, `wished`, and `ownersOf` once across all statements, packs inverted reader lists into `Int32Array`, and `src/internal/staging-reading/findReads.ts` reuses one shared `empty = new Int32Array(0)` for unread coordinates (`AutoMovieKinematicsStatementReads.test.ts` previously passed).
- Approximation: reviewed and not applicable. Sound static dependency analysis.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepares `ways`, `wished`, and `ownersOf` once per `find` call, shares one empty `Int32Array(0)` for unread coordinates, feeds `AutoMovieKinematicsMotionDemand`, `AutoMovieKinematicsSolveOrder`, and `AutoMovieKinematicsStagingReporting` so downstream passes never recompute statement dependencies, and uses no global caches or `WeakMap`, requiring zero playback solves (`AutoMovieKinematicsStatementReads.test.ts` verifies linear `N = 8, 16` scaling and edit/restore parity, previously passed, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true
