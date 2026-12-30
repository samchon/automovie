# src/services/AutoMovieKinematicsStagingReading.ts#AutoMovieKinematicsStagingReading.defaultRank

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Returns the default `AutoMovieStagingRank` for a wish kind (`"relation"`, `"clearance"`, `"balance"`, or `"other"`) from `DEFAULT_RANKS` (`src/internal/staging-reading/DEFAULT_RANKS.ts`). Contains no motion-, action-, character-, or rig-specific branches. Directly verified in `src/internal/staging-reading/readStaging.test.ts:96-112` (all four wish kinds with strict ordering `relation < clearance < balance < other`), `src/internal/contact-resting/appendTouches.test.ts:36`, and `src/internal/target-solving/poseTarget.standing.test.ts:50`. In earlier testing, all three test files passed (overall 934/935 files, 6,380/6,381 tests, with `AutoMovieKinematicsMotionAddition.test.ts:193` as the only failure).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Direct O(1) property lookup.
- Direct calculation: reviewed and applied. Static table lookup (`DEFAULT_RANKS[of]`) with zero computation, solving, or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run.
- Decomposition: reviewed and applied. Centralizes default rank values in one shared constant table.
- Bounds: reviewed and not applicable. Exact constant lookup.
- Simplification: reviewed and applied. Single table lookup with zero allocations.
- Approximation: reviewed and not applicable. Exact lookup.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reads immutable `DEFAULT_RANKS` constant directly with no global caches or `WeakMap`, requiring zero preparation and zero playback solves. In earlier testing, `readStaging.test.ts`, `appendTouches.test.ts`, and `poseTarget.standing.test.ts` passed (overall 934/935 files, 6,380/6,381 tests, with `AutoMovieKinematicsMotionAddition.test.ts:193` as the only failure).

- satisfied: true

# src/services/AutoMovieKinematicsStagingReading.ts#AutoMovieKinematicsStagingReading.locate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Maps a finding path (`segments`) in a mended resolved staging back to its original indices in the authored declaration by accounting for omitted entries in `staging.leftOut` (`src/internal/staging-reading/locateDeclared.ts`). Contains no motion-, action-, character-, or rig-specific branches. Directly verified on single, multiple, and nested omitted entries in `src/internal/staging-reading/readStaging.test.ts:88-106`. In earlier testing, `readStaging.test.ts` passed (overall 934/935 files, 6,380/6,381 tests, with `AutoMovieKinematicsMotionAddition.test.ts:193` as the only failure).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns `segments` directly by reference when `leftOut.length === 0`, doing zero work on clean stagings (`AutoMovieKinematicsStagingReadingControls.test.ts` verifies `locate({ staging: clean, segments }) === segments` and nested edit/restore parity, previously passed `85/85`).
- Direct calculation: reviewed and applied. Shifts numeric list indices directly using sorted per-parent omission lists with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run.
- Decomposition: reviewed and applied. Separates `locateDeclared.prepare(leftOut)` indexing from O(depth) path remapping.
- Bounds: reviewed and not applicable. Exact index offset adjustment.
- Simplification: reviewed and applied. Internal batch callers (`reportPlayed.ts`) hoist `locateDeclared.prepare(staging.leftOut ?? [])` outside per-finding loops, and zero external callers invoke `StagingReading.locate` repeatedly in a loop (verified by monorepo caller scan; public `locate` returns `segments` by identity on clean stagings).
- Approximation: reviewed and not applicable. Exact path index mapping.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Returns `segments` by identity when `leftOut` is empty (`AutoMovieKinematicsStagingReadingControls.test.ts`, previously passed `85/85`), internal batch callers (`reportPlayed.ts`) reuse `locateDeclared.prepare` directly with zero duplicate external batch callers, and uses no global caches or `WeakMap`, requiring zero playback solves.

- satisfied: true

# src/services/AutoMovieKinematicsStagingReading.ts#AutoMovieKinematicsStagingReading.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Resolves a declared `IAutoMovieStaging` and admitted `rigs` into a fully numbered `IAutoMovieResolvedStaging` (unrolling cycles, expanding coordinate tracks and symmetries, validating tolerances/materials/names/dependencies, minimally mending faults, recording `leftOut` paths, resolving `body.replaces?.from` into `body.pickup` via `readBody.ts`, and admitting compiler-resolved `water.volume` in `STATEMENT_FIELDS.ts` for `#8930`) via `src/internal/staging-reading/readStaging.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates numeric/report primitives to `@automovie/geometry` (`AutoMovieGeometryRigReadingOperations`) and iterative mending to `readMended`; previously checked by `AutoMovieKinematicsStagingReading.test.ts` (63/63) and `AutoMovieKinematicsStagingReadingControls.test.ts` (3/3 including widened numeric/vector goal edit/restore parity in earlier testing), plus `#8930` `measureInfluence.test.ts` (3/3) and the earlier suite (935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Only unrolls until-moment cycles for the minimum passes required by bounds (`needed` loop in `readText`), checks tolerances/clearances and `checkMaterials` once on `pass === 0` (verified by `toleranceReads === 1` across multi-pass until-moment cycle expansion in `AutoMovieKinematicsStagingReadingControls.test.ts`, previously passed), defers `warnUnused` until the final cycle count settles, initializes `reading.pendingManners` only when `reading.manners.length > 0`, and skips attaching `leftOut` when empty.
- Direct calculation: reviewed and applied. Resolves names, symmetries, tracks, and duration bounds directly without running any pose solve or simulation.
- Solving: reviewed and not applicable. Zero pose solves or simulations run inside `read` (only finite fixed-point unrolling of nested until-moment cycles where expanding a cycle shifts subsequent occurrence indices, plus minimal fault-recovery rounds in `readMended` on invalid inputs only).
- Decomposition: reviewed and applied. Separates track expansion (`coordinateTracks`), statement listing (`listStatements`), relation partitioning (`partRelations`), entry resolution (`readEntries`), body lifetime resolution (`readBody`), moment bounding (`boundMoments`), and cycle-ring refusal (`refuseRings`).
- Bounds: reviewed and applied. Validates positive tolerances (`distance`, `angle`, `time`, `clearance.tolerance`) and non-negative `clearance.margin` up front via `Reading.checkNumber`.
- Simplification: reviewed and applied. `src/internal/staging-reading/readStaging.ts` skips repeated tolerance/clearance/`checkMaterials` work on cycle-expansion retries (`pass > 0`), defers `warnUnused` until after cycle-count convergence, uses plain loops for `bodies` and `continuing`, and `src/internal/staging-reading/checkMaterials.ts` uses a zero-allocation canonical key (verified by `AutoMovieKinematicsStagingReading.test.ts` 63/63 and `AutoMovieKinematicsStagingReadingControls.test.ts` 3/3 in earlier testing).
- Approximation: reviewed and not applicable. Exact structural resolution and deterministic minimal mending.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One-shot front-end compiler over an immutable `IAutoMovieStaging` and pre-admitted `props.rigs`: reuses pre-admitted rigs, skips repeated tolerance/clearance/material checks on multi-pass until-moment cycle expansion (`toleranceReads === 1`), preserves deterministic seed-based draws invariant to unrelated edits, verifies edit/restore parity on widened numeric/vector fields (`AutoMovieKinematicsStagingReadingControls.test.ts`, previously passed), and uses no global caches or `WeakMap`.

- satisfied: true
