# src/services/AutoMovieKinematicsClearanceMeasuring.ts#AutoMovieKinematicsClearanceMeasuring.IReader.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IReader.at` is implemented by the reader returned from `prepareReader` (`src/internal/clearance-measuring/prepareReader.ts`) through `pairsNear`, and lists link pairs near a pose for an explicitly requested clearance query. It delegates solid preparation/proof to the public `@automovie/physics` root with Geometry curve/box queries only; it computes no mass, gravity, equilibrium or simulation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Pairs are filtered by prepared pair laws and broad-phase balls; only links near enough or named are listed, and no excluded physics work runs.
- Direct calculation: Pair candidates come directly from precomputed laws and `pairsNear` box/ball pruning at the requested second/side.
- Solving: No coordinate is solved; Physics clearance is an explicit geometric proof, not dynamics simulation or fallback.
- Decomposition: Pair tables and travel slices are prepared per time slice; named/global pairs are merged with near pairs in one pass.
- Bounds: Ball distance bounds and the supplied slack determine candidacy; pairs that cannot be decided stay named/untested rather than being invented.
- Simplification: `prepareReader` builds pair tables and lazy travel slices once per reader; `at` reuses those tables instead of rescanning all rigs.
- Approximation: Only conservative broad-phase ball bounds are used; narrow clearance proof is exact/delegated to Physics and unresolved pairs remain open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`at` belongs to an explicit prepared reader; it reuses the reader's prepared pair laws and lazily built travel slices, caches nothing globally, and rebuilds when a new reader is prepared for changed movement/rigs.

- satisfied: true

# src/services/AutoMovieKinematicsClearanceMeasuring.ts#AutoMovieKinematicsClearanceMeasuring.IReader.during

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IReader.during` is implemented by `stages.during` in `prepareReader` (`src/internal/clearance-measuring/prepareReader.ts`), returning pair laws and gaps over an interval via `listStages`/`table.during`/`table.pairsOf`. It is a geometric clearance law query with no mass, gravity, equilibrium or simulation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only pair-law cut times inside the queried interval are visited; table slices already prepared are reused and no excluded physics work occurs.
- Direct calculation: Pair laws are read directly from staged statements and rig rules by `preparePairTable`; `listStages` groups them by time without solving poses.
- Solving: No coordinate or target is solved; no dynamics or physics fallback runs.
- Decomposition: Time is cut at law changes and pair rows are grouped per stage with statements; independent pairs share the same table.
- Bounds: Stage boundaries are exact table cut times; gaps are those stated by rig/statement rules, with no tolerance relaxation.
- Simplification: `stagePairs` memoizes each table time's pairs, and `listStages` avoids rebuilding unchanged multi-pair stages.
- Approximation: Stage laws are exact piecewise-constant intervals; no numeric interpolation is introduced.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`during` uses only its prepared reader's pair table and cached stage rows; it keeps no global state and recomputes nothing outside the queried interval's missing stage entries.

- satisfied: true

# src/services/AutoMovieKinematicsClearanceMeasuring.ts#AutoMovieKinematicsClearanceMeasuring.IReader.seconds

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IReader.seconds` is implemented by `stages.seconds` in `prepareReader`, which returns curve/law cut times, reversals, midpoints and drawn frames through `seenSeconds`/`readerCuts` with a per-call `turnsCache` keyed by curve. It is a pure kinematic sampling schedule with no mass, gravity, equilibrium or simulation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only cuts/turns inside the requested interval are returned; identical request bounds reuse the last copy, and no excluded physics work occurs.
- Direct calculation: Candidate times are collected directly from prepared curve knots/turn caches and pair-table times.
- Solving: No coordinate or target is solved; no dynamics simulation or physics fallback occurs.
- Decomposition: `readerCuts` merges piece times, piece boundaries and holder/jump cuts independently; `seenSeconds` deduplicates/sorts them.
- Bounds: Interval endpoints and motion/stone cuts are included exactly; no time is omitted inside the requested window.
- Simplification: `turnsCache` reuses computed turn arrays per curve; identical `(start,end)` reuses the previous seconds list and returns a copy.
- Approximation: No numeric approximation; it returns exact candidate seconds for subsequent exact proofs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`seconds` caches only the last interval and per-curve turn arrays inside the explicit prepared reader; it returns a fresh array copy so callers cannot mutate cache state, and it retains no global/hidden cache across readers.

- satisfied: true

# src/services/AutoMovieKinematicsClearanceMeasuring.ts#AutoMovieKinematicsClearanceMeasuring.join

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`join` delegates to `joinSolids` (`src/internal/clearance-measuring/joinSolids.ts`), combining per-rig prepared solid answers and Physics-joined bodies into one prepared clearance table for an explicitly requested clearance use. It uses only public Physics/Interface roots, is generic over rigs, and performs no mass, gravity, equilibrium or simulation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only the supplied body parts are merged; already prepared rigs are reused by `join` input and no dynamics work runs.
- Direct calculation: The joined body topology comes directly from `AutoMoviePhysicsClearancePreparing.join`; per-body rules are concatenated without recomputing solids.
- Solving: No coordinate or target is solved; no dynamics or physics fallback is used.
- Decomposition: Each body's `first` offset and rules are concatenated in staging order, preserving independent rig preparations.
- Bounds: Findings and missing solids are preserved by `answerWith`; no tolerance or proof is widened during joining.
- Simplification: `prepare` memoizes per-rig results by rig identity; `join` avoids re-preparing solids already present in `parts`.
- Approximation: No approximation is introduced; joined prepared bodies are passed to Physics unchanged.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`join` is a pure combination of already prepared per-rig answers; it adds one pass over `parts` and a `PhysicsClearancePreparing.join` call, retains no cache, and lets callers reuse one prepared rig across multiple stagings.

- satisfied: true

# src/services/AutoMovieKinematicsClearanceMeasuring.ts#AutoMovieKinematicsClearanceMeasuring.measure

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`measure` delegates to `measureClearances` (`src/internal/clearance-measuring/measureClearances.ts`), proving stated gaps between moving bodies through `preparePairTable`, `boundApartLinks`, `placeUnits` and Physics `provePlaced` over explicit clearance pairs. It is a standalone geometric clearance measurement explicitly requested by the caller, delegates proof to the public Physics root, and performs no mass, gravity, equilibrium or automatic collision response.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only moving bodies' pairs with stated laws are measured; box bounds and recalled proofs skip exact work where clear, and excluded dynamics work is zero.
- Direct calculation: Pairs directly proven clear by `boundApartLinks` or complete recalled searches are recorded without placement; only remaining pairs call `placeUnits`/`provePlaced`.
- Solving: No pose coordinate is solved; clearance proof uses Physics intervals/placements with no physics fallback or dynamics simulation.
- Decomposition: Times are cut where pair laws change; pairs are separated by body/link and box bounds, and complete searches are replayed only as whole collections.
- Bounds: `boundApartLinks` gives a positive lower bound; proof brackets use the time tolerance, and open/unresolved intervals remain `untested` rather than relaxed.
- Simplification: `solidCache` reuses measured solid sizes/grounds per rig; `last`/`lastSearch`/`besideSearch` replay whole proofs only when the complete search matches.
- Approximation: Lower bounds from boxes are conservative; exact placement/proof resolves near pairs, and any unproved remainder is reported as untested.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`measure` is stateless per call: local `history`, `solidCache` and `searches` caches are cleared on return. Explicit `last`/`lastSearch`/`besideSearch` reuse is validated by `samePairSearch` and complete-budget proof entries, never by a global cache, so an edited movement rebuilds changed searches while unchanged spans replay.

- satisfied: true

# src/services/AutoMovieKinematicsClearanceMeasuring.ts#AutoMovieKinematicsClearanceMeasuring.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` delegates to `prepareSolids` (`src/internal/clearance-measuring/prepareSolids.ts`), preparing each rig's solids through `AutoMoviePhysicsClearancePreparing.prepare` and reading rig-stated rules through `findRigRules`. This is an explicitly requested standalone clearance preparation that uses Geometry/Physics public roots and no mass, gravity, equilibrium or simulation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Each distinct rig is prepared once; a single-rig request skips the memo map, and no excluded dynamics work runs.
- Direct calculation: Solid topology is handed directly to Physics preparation and rules are extracted directly from the rig (`findRigRules`).
- Solving: No pose or coordinate is solved; no dynamics or physics fallback exists.
- Decomposition: Rig preparations are independent; `prepareSolids` concatenates them into one indexed body list with `first` offsets.
- Bounds: Physics preparation findings/errors are relayed unchanged; no tolerance is altered.
- Simplification: The `prepared` Map reuses identical rig objects within one call instead of preparing the same solids twice.
- Approximation: No numeric approximation is introduced; solid preparation is exact delegation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepare` keeps its rig memo local to one call and allows callers to retain the result or combine per-rig results via `join`; it stores no global cache. Re-preparing different rigs or an edited rig rebuilds from current inputs.

- satisfied: true

# src/services/AutoMovieKinematicsClearanceMeasuring.ts#AutoMovieKinematicsClearanceMeasuring.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`read` delegates to `prepareReader` (`src/internal/clearance-measuring/prepareReader.ts`), returning an explicit reader for pair laws, stages and sampling seconds over a movement. It is a kinematic clearance reader using Geometry/Physics types only and performs no mass, gravity, equilibrium or simulation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Preparation builds pair laws and slice schedules once; lazy slices and travel preparations are created only when first queried, and no excluded physics work occurs.
- Direct calculation: Pair laws come directly from `preparePairTable`; `LinkTravel.prepare` creates curve/travel callbacks for the queried slice.
- Solving: No pose is solved by `read`; travel/placement read the supplied pieces directly.
- Decomposition: Reader separates `stages` (during/seconds) from at-query travel slices, grouping distinct piece edge times and pair laws.
- Bounds: Copying `seconds` returns a new interval list and slice boundaries preserve exact piece edges; no tolerance changes occur.
- Simplification: `stagePairs` and ranked pair maps are memoized per table state; identical consecutive piece sets reuse the previous travel slice.
- Approximation: Travel and pair laws are exact piecewise data; later Physics proof handles unresolved continuous bounds.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`read` explicitly prepares a reader for repeated queries of one movement; it caches tables/slices inside that returned reader and is invalidated only by creating a new reader, with no global or hidden cache. It reuses `LinkTravel.prepare` instead of duplicating curve placement.

- satisfied: true
