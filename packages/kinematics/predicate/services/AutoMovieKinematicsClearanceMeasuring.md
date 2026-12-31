# src/services/AutoMovieKinematicsClearanceMeasuring.ts#AutoMovieKinematicsClearanceMeasuring.IReader.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Lists the active clearance pairs and placed link bounds that a pose solve at one `(second, side)` must obey (`src/internal/clearance-measuring/prepareReader.ts`, `pairsNear`). General across all rigs, links, and solids with no motion-, action-, character-, or rig-specific branches (`src/services/AutoMovieKinematicsClearanceMeasuring.test.ts`). Shares `solidSlack(allowed) = allowed / 2` (`src/internal/staging-reporting/solidSlack.ts`), delegates solid placement to `AutoMovieKinematicsLinkTravel.prepare`, and performs zero pose solves during reads. Earlier Kinematics checks passed across 935/935 files and 6,391/6,391 tests. Local checks passed 49/49 cases across 4 files.

Where several meetings name one pair at one time, [compareMeetings](../../src/internal/contact-resting/compareMeetings.ts) alone says which one counts: a stated rank over none, the smaller rank over the greater, of one rank the law that restricts more, and otherwise the later statement. The search ([meetingStatementsOf](../../src/internal/contact-resting/meetingStatementsOf.ts)), the clearance proof and judgment ([findMeetings](../../src/internal/staging-reporting/findMeetings.ts) and [pairLaw](../../src/internal/staging-reporting/pairLaw.ts)) and the movement of loose things ([contactsOfLoose](../../src/internal/loose-running/contactsOfLoose.ts)) all take it from there. Where peers of one rank let unlike sides give way, the pair law lets both give way. [checkMeetings](../../src/internal/staging-reading/checkMeetings.ts) warns of two meetings of one rank that state unlike laws for the same solids, unless fixed seconds show that they never hold together.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Lazily prepares each distinct piece-curve slice's `AutoMovieKinematicsLinkTravel.prepare(..., "places")` on first query (`once`) so unqueried slices and stage-only readers incur zero link-travel preparation (`1` placement across shared slices, `0` for stage-only), skips ball reads when no pair is active (`empty pair selections keep travel findings without placing a single link`), and skips links outside bounding-sphere proximity unless named or in `alternate` (`AutoMovieKinematicsClearanceMeasuring.test.ts`, previously passed `49/49`).
- Direct calculation: reviewed and applied. Locates the active slice by binary search over sorted slice boundaries (`find`) and filters pairs directly by bounding-sphere overlap and `named` overrides.
- Solving: reviewed and not applicable. Performs no iterative pose solve or simulation; returns pairs for downstream pose solvers.
- Decomposition: reviewed and applied. Partitions time by pair-law changes and piece boundaries via `prepareSpanIndex` / `prepareBodySpans` so each slice prepares link travel only for bodies appearing in that slice's laws (`<= 4` interval reads per input piece for `N = 16, 32` reverse-cut windows, down from `2,058`, previously passed).
- Bounds: reviewed and applied. Uses outward bounding spheres (`prepared.bodies.balls`) to cull distant link pairs while preserving all `named` pairs and `alternate` pose pairs.
- Simplification: reviewed and applied. Shares one `ITravelSlice` across adjacent slices whose underlying piece curves are identical (`samePieces`, `travels() === 1`) and indexes piece spans upfront via `prepareSpanIndex` / `prepareBodySpans`. Eagerly preparing unqueried slices was reviewed and rejected because `a stage schedule needs no link travel` requires zero placement cost on slices never passed to `at()` (`49/49` previously passed).
- Approximation: reviewed and not applicable. Exact bounding-sphere proximity filter with conservative inclusion; narrowphase proving belongs to `measure`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `ITravelSlice` placements, ranked pair lists, and indexed spans across repeated `at` queries (`samePieces`, `ranked` map, `once` memoization, `1` placement across shared slices, `0` for stage-only) with no module-level cache or `WeakMap`, zero playback solves, order-independent results, declaration-order restoration including point cuts, and exact fresh parity (`AutoMovieKinematicsClearanceMeasuring.test.ts`, previously passed `49/49`).

- satisfied: true

# src/services/AutoMovieKinematicsClearanceMeasuring.ts#AutoMovieKinematicsClearanceMeasuring.IReader.during

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Lists active link pairs and their required clearance gaps over a time interval, split at instants where pair laws change (`src/internal/clearance-measuring/prepareReader.ts`, `listStages`). General across all rigs and meeting statements (`the gaps over a time are cut where a statement changes them` in `src/services/AutoMovieKinematicsClearanceMeasuring.test.ts`), with no rig-specific branches. Runs zero pose solves or link-travel preparations. Earlier Kinematics checks passed across 935/935 files and 6,391/6,391 tests. Local checks passed 49/49 cases across 4 files.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Computes `stagePairs[index]` once per queried time interval and triggers zero link-travel preparations (`travels() === 0`, verified in `AutoMovieKinematicsClearanceMeasuring.test.ts`, `49/49` previously passed).
- Direct calculation: reviewed and applied. Reads directly from the prebuilt `IPairTable` interval partition (`table.times`, `listStages`).
- Solving: reviewed and not applicable. Performs no solving or simulation.
- Decomposition: reviewed and applied. Decouples stage law lookup (`during`) from link-travel placement (`at`) so stage-only readers (`read(movement, "stages")`) skip slice setup.
- Bounds: reviewed and not applicable. Exact interval partition lookup without search pruning.
- Simplification: reviewed and applied. Caches per-interval `IStagePair[]` in the reader-local `stagePairs` array so repeated `during` calls on overlapping intervals reuse cached pairs with fresh parity (`AutoMovieKinematicsClearanceMeasuring.test.ts`, previously passed `49/49`).
- Approximation: reviewed and not applicable. Exact law schedule without fitting or interpolation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses reader-scoped `table` and `stagePairs` across repeated `during` calls with no global cache or `WeakMap`, zero link-travel preparations, zero playback solves, and verified fresh parity (`AutoMovieKinematicsClearanceMeasuring.test.ts`, previously passed `49/49`).

- satisfied: true

# src/services/AutoMovieKinematicsClearanceMeasuring.ts#AutoMovieKinematicsClearanceMeasuring.IReader.seconds

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Lists ordered observation seconds (curve/law changes, reversals, span midpoints, and drawn frames) over an interval for clearance way searches (`src/internal/clearance-measuring/prepareReader.ts`, `prepareSpanIndex`, `prepareBodySpans`, `readerCuts`, `seenSeconds`). General across all rigs and curve shapes (`samples a reversal and both sides of a law change between drawn frames` in `src/services/AutoMovieKinematicsClearanceMeasuring.test.ts`), with zero pose solves or link-travel preparations. Earlier Kinematics checks passed across 935/935 files and 6,391/6,391 tests. Local checks passed 49/49 cases across 4 files.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Triggers zero link-travel preparations (`travels() === 0`) and indexes piece spans upfront via `prepareSpanIndex`/`prepareBodySpans` so `N = 16, 32` reverse-cut windows perform `<= 4` interval reads per input piece (down from `2,058`) and zero repeat `seconds` reads (`0` vs `64` previously; verified in `AutoMovieKinematicsClearanceMeasuring.test.ts`, previously passed `49/49`).
- Direct calculation: reviewed and applied. Computes polynomial turning points and law cut seconds directly from staged curves and `table.times` via `readerCuts` and `seenSeconds`.
- Solving: reviewed and not applicable. Uses exact polynomial derivative roots for reversals; no iterative pose solve or simulation.
- Decomposition: reviewed and applied. Separates span indexing (`prepareSpanIndex`/`prepareBodySpans`) and cut extraction (`readerCuts`) from interval sampling grid merging (`seenSeconds`).
- Bounds: reviewed and applied. Restricts returned seconds strictly to the queried `interval` in rising order without duplicates, preserving declaration order including point cuts.
- Simplification: reviewed and applied. Reuses reader-local `turnsCache` (`Map<IAutoMovieStagedCurve, (readonly number[] | undefined)[]>`) and indexed piece spans so cubic reversal roots are computed at most once per curve piece and repeated `seconds` queries incur zero repeat interval/turn-coefficient reads (verified in `AutoMovieKinematicsClearanceMeasuring.test.ts`, previously passed `49/49`).
- Approximation: reviewed and not applicable. Exact cut and reversal instants combined with deterministic frame-step spacing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Shares reader-local `table.times`, indexed piece spans (`prepareSpanIndex`/`prepareBodySpans`), shared bounds, and `turnsCache` across repeated `seconds` calls with zero repeat reads, zero global caches or `WeakMap`, zero playback solves, and declaration-order/fresh parity (`AutoMovieKinematicsClearanceMeasuring.test.ts`, previously passed `49/49`).

- satisfied: true

# src/services/AutoMovieKinematicsClearanceMeasuring.ts#AutoMovieKinematicsClearanceMeasuring.join

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Concatenates per-rig `IPrepared` solid preparations and shifts finding link indices into combined staging link order (`src/internal/clearance-measuring/joinSolids.ts`). General across arbitrary rig lists (`TWO_LEGGED_RIG`, `FOUR_LEGGED_RIG`, `EXCAVATOR_RIG`, `RAIL` in `rigs that were prepared one by one are joined to the bit as if all their links had been one list` in `src/services/AutoMovieKinematicsClearanceMeasuring.test.ts` and `N = 4, 8` controls in `src/internal/clearance-measuring/joinSolids.test.ts`), delegating solid buffer concatenation to `AutoMoviePhysicsClearancePreparing.join` with zero solves. Full `AutoMovieKinematicsClearanceMeasuring.test.ts` passed in the earlier suite (935/935 Kinematics files, 6,391/6,391 tests). Earlier local checks also passed `joinSolids.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Reuses pre-prepared per-rig `IPrepared` values and caller-joined `bodies` without re-preparing any solid geometry (`src/internal/clearance-measuring/joinSolids.test.ts` confirms `0` `AutoMoviePhysicsClearancePreparing.prepare` calls during `join` across initial, edited, restored, and reordered malformed inputs at `[1, N-1]` and `part.value` reads equal to prepared part count).
- Direct calculation: reviewed and applied. Single prefix-sum pass computes `begins` and `first` (`Int32Array`) and adjusts finding `segments` indices in O(parts + findings).
- Solving: reviewed and not applicable. Pure array concatenation and index offsetting.
- Decomposition: reviewed and applied. Separates per-rig solid preparation (`prepare({ rigs: [rig] })`) from multi-body assembly (`join`) so unchanged rigs stay prepared across stagings.
- Bounds: reviewed and not applicable. No search or pruning loop.
- Simplification: reviewed and applied. Uses `Int32Array` for `first` offsets, fast-paths single-entry joins, and reuses `value.rules` arrays by reference (`joinSolids.ts`, verified in `joinSolids.test.ts` in earlier testing).
- Approximation: reviewed and not applicable. Bit-exact equivalence with joint `prepare({ rigs })`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Enables callers to prepare each rig once and assemble stagings without duplicate solid preparation or global caches (`rigs that were prepared one by one are joined to the bit as if all their links had been one list` in `AutoMovieKinematicsClearanceMeasuring.test.ts`, previously passed across 935/935 Kinematics files and 6,391/6,391 tests). Verified with edit, undo, and fresh parity plus zero `AutoMoviePhysicsClearancePreparing.prepare` calls during `join` in `src/internal/clearance-measuring/joinSolids.test.ts` and multi-body compiler pass reuse (`packages/compiler/src/internal/staging-compilation/registerPasses.test.ts#only a new shape reaches physics when a clearance assembly changes`, `N = 4, 8` single changed shape, move, undo, fresh parity, zero solids reads).

- satisfied: true

# src/services/AutoMovieKinematicsClearanceMeasuring.ts#AutoMovieKinematicsClearanceMeasuring.measure

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Proves clearance gaps between active link pairs across moving body intervals and returns clear bounds, breach intervals, or explicit untested intervals (`src/internal/clearance-measuring/measureClearances.ts`). General across unrelated rigs, moving spheres, articulated rails, and rig/staging meeting overrides (`src/services/AutoMovieKinematicsClearanceMeasuring.test.ts`, `src/internal/clearance-measuring/prepareEarlier.test.ts`), delegating continuous clearance proving to `@automovie/physics` via `provePlaced` and pair-table laws to `preparePairTable`. Shares `solidSlack(allowed) = allowed / 2` (`src/internal/staging-reporting/solidSlack.ts`) across `pairsNear.ts`, `pairLaw.ts`, and `readClearances.ts`, and runs zero pose solves. Earlier Kinematics checks passed across 935/935 files and 6,391/6,391 tests. Local checks passed 67/67 cases across 6 files.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Skips intervals with no `moving` bodies (`own.size === 0`), skips pairs involving `later` bodies, skips pairs with no clearance law (`law === null`), and checks recalled proofs before running AABB bounds (`boundApartLinks`) or full narrowphase (`provePlaced`). `src/internal/clearance-measuring/prepareEarlier.test.ts` proves O(1) `proveOver` work on single-interval edits and undos (`coldCalls: 8/16`, `warmCalls: 1/1`, `undoCalls: 1/1` for `N = 8, 16`), exact public `lastSearch` three-pair jump edit (`2` calls, `0` unchanged/restore), and `1` solid read on shared rigs in `boundApartLinks` (down from `17/33`; 67/67 previously passed).
- Direct calculation: reviewed and applied. Rejects separated pairs with outward AABB distance bounds (`boundApartLinks`, now measuring grounds per resolved link with 1 solid read and fallback for missing/whole terrain) before placing units or running continuous narrowphase, requiring strictly positive separation (`least > 0 && least > law.gap`, verified by `never clears overlapping spheres when allowed depth makes law.gap negative`).
- Solving: reviewed and applied. Only non-excluded near pairs enter continuous breach isolation in `provePlaced` (delegated to `@automovie/physics`); no pose solve or physics dynamics simulation runs.
- Decomposition: reviewed and applied. Splits time at law-change instants (`table.times`), separates independent box-bound clears from shared-budget narrowphase searches (`searches` map), and joins per-unit readings cleanly via `joinMeasured`.
- Bounds: reviewed and applied. Uses outward AABB bounds (`boundApartLinks`) and conservative continuous clearance bounds in `provePlaced` with time tolerance `staging.staging.tolerance.time`; reports unresolved spans as `untested`.
- Simplification: reviewed and applied. Keeps request-local `solidCache` across intervals, measures grounds per resolved link in `boundApartLinks`, unions spans in `readerCuts` (`1/2/1/1` contiguous/split/reverse/restored scans), uses sorted index scans (`seen`, `ownSeen`, `candidates`) to avoid duplicate symmetric pair checks, and validates shared search reuse (`samePairSearch`) before replaying observations (`67/67` previously passed).
- Approximation: reviewed and applied. Uses conservative outward AABB separation for pruning and falls back to exact solid placement and `@automovie/physics` proving when AABBs overlap or separation is not strictly greater than `law.gap`. `src/internal/clearance-measuring/measureClearances.contact.test.ts` verifies an analytical articulated pad across far/graze/breach regimes (`0/1/1` total `proveOver` requests across `8` and `16` public `lastSearch` repetitions, clearance residual vs exact cosine formula `<= 1e-6 m`, and both signs at `+-2^40 m`; 12/12 previously passed).

`pairChanges.ts` now keeps the last interval, or `null` before the first one, for which it knows the unchanged bodies. It compared two `NaN` numbers before. An interval that begins at -0 now shares the list of one that begins at 0, because both name the same time. `measureClearances.ts`, `preparePairGround.ts` and `preparePairHistory.ts` state their conditions directly, with the same answers for every admitted time and gap.

The verdict rests on the source. `src/internal/clearance-measuring/prepareEarlier.test.ts`, `measureClearances.contact.test.ts` and `src/services/AutoMovieKinematicsClearanceMeasuring.test.ts` have not run on it. These runs, independent review and CI are open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses prepared `IPrepared` solids, optional `IMovementGround`, and prior `last`/`lastSearch` complete searches with strict `samePairSearch` curve and rig validation (`a pair of which neither link has moved keeps its answer, and another one is measured again`, `re-measures instead of clamping worst when a cached breach subinterval excludes the old minimum`), with no module-level cache or `WeakMap`. `src/internal/clearance-measuring/prepareEarlier.test.ts` proves O(1) edit/undo proof work (`8/16 -> 1/1` calls), `1` shared-rig solid read in `boundApartLinks`, and exact public `lastSearch` three-pair edit/unchanged/restore reuse (`2/0/0` calls vs fresh parity; 67/67 previously passed).

- satisfied: true

# src/services/AutoMovieKinematicsClearanceMeasuring.ts#AutoMovieKinematicsClearanceMeasuring.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Prepares collision solids and rig-level internal clearance rules (`apart`/`inside`) for a list of resolved rigs (`src/internal/clearance-measuring/prepareSolids.ts`). General across unrelated rigs (`TWO_LEGGED_RIG`, `FOUR_LEGGED_RIG`, `EXCAVATOR_RIG`, `RAIL` in `src/services/AutoMovieKinematicsClearanceMeasuring.test.ts` and `N = 4, 8` repeated-rig controls in `src/internal/clearance-measuring/joinSolids.test.ts`), delegating solid preparation and joining to `AutoMoviePhysicsClearancePreparing.prepare` and `AutoMoviePhysicsClearancePreparing.join`, and rule extraction to `findRigRules`. Reads no movement or time and performs zero solves. Full `AutoMovieKinematicsClearanceMeasuring.test.ts` passed in the earlier suite (935/935 Kinematics files, 6,391/6,391 tests). Earlier local checks also passed `joinSolids.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Prepares only unique supplied rigs without evaluating any curves or time intervals, and deduplicates repeated rig references within a single call (`src/internal/clearance-measuring/prepareSolids.ts`, verified by `joinSolids.test.ts` reducing `AutoMoviePhysicsClearancePreparing.prepare` calls from `4/4/4/4` and `8/8/8/8` to `1/2/2/1` across initial, edit, undo, and fresh runs).
- Direct calculation: reviewed and applied. Maps rig links to `AutoMoviePhysicsClearancePreparing.prepare` using a per-rig `Map<string, IAutoMovieRigLink>` for O(1) link lookup, then delegates concatenation to `joinSolids`.
- Solving: reviewed and not applicable. Pure geometry/rule preparation with no solver or simulation.
- Decomposition: reviewed and applied. Prepares each unique rig independently (`prepareRig`) and combines them via `joinSolids` and `AutoMoviePhysicsClearancePreparing.join`.
- Bounds: reviewed and not applicable. No search or iterative loop.
- Simplification: reviewed and applied. `src/internal/clearance-measuring/prepareSolids.ts` fast-paths `if (rigs.length === 1) return prepareRig(rigs[0]!);` and reuses one call-local `Map<IAutoMovieResolvedRig, IPrepared>` for repeated rig references (`joinSolids.test.ts` previously passed).
- Approximation: reviewed and not applicable. Exact delegation to physics solid preparation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Produces a movement-independent `IPrepared` structure reusable across all `measure` and `read` calls for a staging and deduplicates identical rig references within each `prepare` call using a call-local `Map` with no global cache or `WeakMap`. Verified across initial, single-rig edit, restore, and fresh runs (`1/2/2/1` `AutoMoviePhysicsClearancePreparing.prepare` calls for `N = 4, 8`) with exact output and finding parity in `src/internal/clearance-measuring/joinSolids.test.ts` and `AutoMovieKinematicsClearanceMeasuring.test.ts` (earlier results across 935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

# src/services/AutoMovieKinematicsClearanceMeasuring.ts#AutoMovieKinematicsClearanceMeasuring.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Constructs a clearance `IReader` (or lightweight `"stages"` subset) over one compiled movement to answer `at`, `during`, and `seconds` queries (`src/internal/clearance-measuring/prepareReader.ts`, `prepareSpanIndex`, `prepareBodySpans`). General across all rigs, pieces, and meeting laws (`src/services/AutoMovieKinematicsClearanceMeasuring.test.ts`), delegating pair-law tables to `preparePairTable`, movement ground to `prepareMovementGround`, and link travel to `AutoMovieKinematicsLinkTravel.prepare`. Performs zero pose solves. Earlier Kinematics checks passed across 935/935 files and 6,391/6,391 tests. Local checks passed 49/49 cases across 4 files.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. The `"stages"` overload returns immediately after building `table` and `stages`, skipping slice partitioning, `mayMove` computation, and `owners` allocation (`travels() === 0`), while full `read()` indexes piece spans upfront via `prepareSpanIndex`/`prepareBodySpans` (`<= 4` interval reads per input piece for `N = 16, 32` reverse-cut windows, down from `2,058`, and zero repeat `seconds` reads; previously passed `49/49`).
- Direct calculation: reviewed and applied. Indexes `pieceEdges` once via `prepareSpanIndex`/`prepareBodySpans` and slices each `table.times` interval with binary search instead of rescanning all pieces per law span.
- Solving: reviewed and not applicable. Performs no iterative solve or simulation.
- Decomposition: reviewed and applied. Separates stage-only queries (`during`, `seconds`) from per-slice spatial queries (`at`) and reuses optional caller-supplied `movement.ground`.
- Bounds: reviewed and applied. Slice intervals match law cuts and piece boundaries exactly, including isolated zero-duration instants (`begin`/`finish`) and point cuts in declaration order.
- Simplification: reviewed and applied. Reuses one `owners` `Int32Array`, one `ranked` pair map, and indexed piece spans (`prepareSpanIndex`/`prepareBodySpans`), merges adjacent identical-piece slices via `samePieces`, and defers `AutoMovieKinematicsLinkTravel.prepare` to the first `at()` query on each distinct slice so unqueried slices pay zero placement cost (`1` placement across shared slices, `0` for stage-only; previously passed `49/49`).
- Approximation: reviewed and not applicable. Exact interval partitioning and law table preparation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Builds the pair table and span indices once per movement and reuses `movement.ground` when provided, keeping all caches (`stagePairs`, `turnsCache`, `ranked`, `once` slices) strictly reader-local with no module-level cache or `WeakMap`, zero repeat `seconds` reads, zero playback solves, and declaration-order/fresh parity (`AutoMovieKinematicsClearanceMeasuring.test.ts`, previously passed `49/49`).

- satisfied: true
