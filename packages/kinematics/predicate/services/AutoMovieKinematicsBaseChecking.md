# src/services/AutoMovieKinematicsBaseChecking.ts#AutoMovieKinematicsBaseChecking.check

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Audits a compiled movement over a time interval against rig limits, couplings, balance, clearances, velocity jumps, and staging statements, and partitions unmet violations into minimal coupled solver spans (`src/internal/least-work/checkMovement.ts`). Uses the same general checks across unrelated rigs (`EXCAVATOR_RIG`, `FOUR_LEGGED_RIG`, `TWO_LEGGED_RIG`, wheeled carts, and multi-arm racks in `src/services/AutoMovieKinematicsBaseChecking.test.ts`) with no motion-, action-, character-, or rig-specific branches. Moves nothing and performs no pose solves; delegates spatial, polynomial, and contact checks to internal kinematics helpers and `@automovie/geometry` / `@automovie/physics` primitives. Earlier checks passed across 935/935 Kinematics files and 6,391/6,391 tests. The controls included 16 co-motion static-gap variants with `solidSlack` in `src/internal/least-work/readClearances.test.ts` and checks of `prepared`, `beside`, and edit/undo parity.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Lazily prepares `prepared` when omitted, skips rate-cut partitioning when no speed or acceleration limits exist (`only rate checks partition %i named seconds on the first declared stroke`), and skips balance checks for loose simulated bodies and flights; `readClearances` performs only a linear read over caller-supplied pre-measured `clearances` without running narrowphase.
- Direct calculation: reviewed and applied. Evaluates polynomial rig ranges and coordinate rate goals analytically over cubic pieces without time-step sampling; checks stationary spans only at endpoints.
- Solving: reviewed and applied. Runs no pose solver or dynamics simulation; only builds connected solver spans (`chooseSpans`) from actual violations so met movements return zero spans.
- Decomposition: reviewed and applied. Splits violations into independent connected components by shared unknowns and overlapping intervals (`wishes that share a joint at one time are one solve and all others are apart`, `a board under one foot opens that leg alone, however high it is`).
- Bounds: reviewed and applied. Uses outward polynomial extrema (`ranges`) and exact root crossings for cubic limits, aligns solid/stick clearance violation weights with `solidSlack(near)`, and uses `FRAME_STEP` (`1/30 s`) sampling plus knot midpoints for non-polynomial measures; records untested intervals explicitly when mass, force, or wanted curves are absent.
- Simplification: reviewed and applied. Reuses one position cubic extrema series per coordinate across lower and upper range bounds (`ranges` deduplication in `checkMovement.ts`), and `prepareCheck` shares lazy `parts`/`holders`/`distances`/`graph`/`sharedLimits` and `prior` static requirements across looks.
- Approximation: reviewed and not applicable. Performs zero curve fitting or surrogate interpolation; evaluates cubic coordinate ranges and measured ball borders analytically over all time (`a measured border catches a turn between pictures in the check and the written motion`) and evaluates non-polynomial frame goals directly at knots, midpoints, and `FRAME_STEP` (`1/30 s`) as specified by `AutoMovieKinematicsBaseChecking.check`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Accepts reusable `prepared` staging metadata and `last` / `beside` prior check results to reuse unchanged requirement and support answers across looks (`behind another look the answer is that of a first one, and what did not move is not tested again`, `a look that ends earlier than the last one tests only what had a miss`, `prepare shares lazy checks across repeated looks, reuses static requirements via prior, and beside matches fresh across edits and undo`), with no global cache or `WeakMap`, zero playback solves, and bit-for-bit edit/undo parity against fresh checks. `clearances` in `IAnswers` is a cheap linear filter over caller-supplied pre-measured clearance results.

- satisfied: true

# src/services/AutoMovieKinematicsBaseChecking.ts#AutoMovieKinematicsBaseChecking.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Precomputes movement-independent rig limit requirements, jump reasons, part schedules, and statement metadata for one staging and schedule, with optional `prior?: IPrepared | null` reuse across schedule edits (`src/services/AutoMovieKinematicsBaseChecking.ts` -> `src/internal/least-work/prepareCheck.ts`). General across all rigs and statements with no motion-, action-, character-, or rig-specific branches. Delegates holder reading to `AutoMovieKinematicsHolderReading.read`, clearance ground preparation to `prepareMovementGround`, and tie ground preparation to `prepareTieGround`; runs zero solves. Verified directly in `src/services/AutoMovieKinematicsBaseChecking.test.ts` (`prepare shares lazy checks across repeated looks, reuses static requirements via prior, and beside matches fresh across edits and undo`, previously passed; the earlier Kinematics suite passed 6,391/6,391).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Defers `holders`, `distances`, `graph`, `parts` (lazy getter `get parts()`), and `sharedLimits` (rate allowances and rate cuts) behind lazy accessors so a pure range check never builds rate cuts, part schedules, holder tables, clearance ground, or the dependency graph (`AutoMovieKinematicsBaseChecking.test.ts`, previously passed).
- Direct calculation: reviewed and applied. Computes schedule bounds, body sets, and statement intervals directly in linear passes over bodies and statements.
- Solving: reviewed and not applicable. Performs no solving or simulation.
- Decomposition: reviewed and applied. Separates per-body rig requirements (`rigs`), per-statement metadata (`statements`), and lazy cross-body structures (`holders`, `distances`, `graph`).
- Bounds: reviewed and not applicable. No iterative search or refinement runs during preparation.
- Simplification: reviewed and applied. Public `AutoMovieKinematicsBaseChecking.prepare(props, prior)` now forwards optional `prior` directly to `prepareCheck(props, prior)` so callers re-preparing on the same staging reuse `independentOfSchedule` requirement closures and `statements[i].bodies`/`ground`/`plain` by identity (`prepare shares lazy checks across repeated looks, reuses static requirements via prior, and beside matches fresh across edits and undo` asserts exact `.test` and `.bodies` reference identity, previously passed).
- Approximation: reviewed and not applicable. Exact structural preparation without fitting or interpolation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Returns a request-scoped `IPrepared` object with lazy memoized accessors (`holders`, `distances`, `parts`, `graph`, `sharedLimits`), supports optional `prior` reuse across schedule edits on the same staging, and uses no module-level cache or `WeakMap`. `AutoMovieKinematicsBaseChecking.test.ts` (`prepare shares lazy checks across repeated looks, reuses static requirements via prior, and beside matches fresh across edits and undo`) directly verifies `prepare`, `prior` reference reuse, repeated `check` sharing, and edit/undo parity.

- satisfied: true
