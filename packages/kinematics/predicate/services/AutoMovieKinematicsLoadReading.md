# src/services/AutoMovieKinematicsLoadReading.ts#AutoMovieKinematicsLoadReading.IReader.over

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Searches a prepared relation-load reader for the first second inside an interval at which a motion relation's bearing force magnitude exceeds `most`, returning `{ second, missing }` (`src/internal/motion-measuring/prepareRelationLoads.ts` -> `findLoadOver(props, search)`). General across arbitrary rigs, relations, and time tolerances (`src/services/AutoMovieKinematicsLoadReading.test.ts`, `one standing force answers %i changing bounds across a gravity edit and undo`), delegating bearing evaluation to shared `ILoadSearch` and `@automovie/geometry` (`AutoMovieGeometryVector3.length`) with zero pose solves. Earlier local and package checks passed (935/935 Kinematics files, 6,391/6,391 tests).

The prepared interval search can consume the revised [bearing measurement](../../src/internal/motion-measuring/prepareBearingMeasure.ts). It now reports an open measurement before dividing by a nonpositive group mass. The earlier results predate this change. Recheck `src/services/AutoMovieKinematicsLoadReading.test.ts#a force that is over its bound from the begin is found there, and one below it nowhere`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns immediately without allocating `IMeasureContext` when the relation index is out of range or `!(start < end)` (`one standing force answers %i changing bounds across a gravity edit and undo` asserts `preparations === 0` on inactive intervals), and skips cut scanning and bearing re-evaluation whenever `search.standing` already proved a standing force covering `[start, end]`.
- Direct calculation: reviewed and applied. Evaluates proved standing spans in O(1) from `search.standing`, and precomputes non-fixed frame bodies (`aBodies`, `bBodies`) once per active query.
- Solving: reviewed and applied. Uses 1D bisection between `below` and `above` only when a crossing is detected, stopping at `tolerance.time` or adjacent binary64 floats (`!(below < middle && middle < above)`).
- Decomposition: reviewed and applied. Restricts cut collection (`cutBodies`) to bodies referenced by the relation's two frames and tests interior cuts on both `"left"` and `"right"` sides.
- Bounds: reviewed and applied. Clips query to `relation.interval`, stops at the first exceeding bracket, and returns explicit `missing` strings when a relation or load is unresolved.
- Simplification: reviewed and applied. Shares reader-scoped `search.context`, `search.measure`, and `search.standing` across repeated bound queries (`preparations === 1` across `N = 8, 16` in `AutoMovieKinematicsLoadReading.test.ts`, previously passed).
- Approximation: reviewed and not applicable. Performs zero curve fitting or surrogate interpolation; evaluates exact equilibrium bearing forces via `prepareBearingMeasure` on its documented scan points (`seenSeconds`: cuts, span midpoints, and drawn pictures) and bisects detected crossings to `tolerance.time` or adjacent binary64 floats (`19/19` previously passed).

The prepared interval search previously passed an eagerly prepared bounded solver to the support calculation. The getter in [prepareBearingMeasure](../../src/internal/motion-measuring/prepareBearingMeasure.ts) now supplies one solver on first bounded demand and none for missing contacts or a zero resultant. These counts still need a separate construction control.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Shares reader-scoped `ILoadSearch` (`context`, `measure`, and `standing` force cache) across repeated bound queries with no global cache or `WeakMap` and zero playback solves. `src/services/AutoMovieKinematicsLoadReading.test.ts` (`one standing force answers %i changing bounds across a gravity edit and undo`) verifies `preparations === 0` on inactive intervals, `preparations === 1` across `N = 8, 16` changing bounds and subintervals, and exact parity against single-shot `AutoMovieKinematicsLoadReading.over` across gravity edits and undo.

The prepared interval search depends on the revised [phase reader](../../src/internal/mass-movement/preparePhaseContacts.ts). Repeat fresh comparisons after a gravity edit and restoration, including both limits of a cut and first-read preparation counts. Independent proof and current CI remain pending.

- satisfied: false

# src/services/AutoMovieKinematicsLoadReading.ts#AutoMovieKinematicsLoadReading.IReader.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Returns the world-space bearing force, moment, and application point (or `null` when inactive, or `unknown` when unresolved) for every relation of a compiled motion at `(second, side)` in motion relation order (`src/internal/motion-measuring/prepareRelationLoads.ts`). General across unrelated rigs and multi-foot stances (`FOUR_LEGGED_RIG`, `GROUND_RIG`, 100 kg crates, 2-foot and 4-foot stances in `src/services/AutoMovieKinematicsLoadReading.test.ts` and `AutoMovieKinematicsLoadReading.stance.test.ts`), delegating load sharing to `AutoMovieKinematicsMassSupport` via `prepareBearingMeasure` and `prepareLoads` with zero pose solves. All `LoadReading` controls passed locally and the earlier Kinematics suite passed 935/935 files and 6,391/6,391 tests.

The prepared instant reader can consume the revised [bearing measurement](../../src/internal/motion-measuring/prepareBearingMeasure.ts). It now reports an open measurement before dividing by a nonpositive group mass. The earlier results predate this change. Recheck `src/services/AutoMovieKinematicsLoadReading.test.ts#stationary phase loads reuse the prepared weight and keep each side and returned vector independent`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns `[]` immediately when `motion.relations` is empty, returns all `null` without allocating `IMeasureContext` or reading staging/gravity/tolerance when no relation holds at `(second, side)` (`only an active relation needs bearing work on %i reads`), and resolves each relation occurrence and `prepareBearingMeasure` only when an active relation requires it.
- Direct calculation: reviewed and applied. For stationary phases with constant support (`standingLoads`), selects precomputed phase loads in O(1) without re-weighing rig link masses (`stationary phase loads reuse the prepared weight and keep each side and returned vector independent`), returning fresh vector copies so callers cannot alias internal state.
- Solving: reviewed and applied. Delegates instantaneous static/dynamic load distribution across shared contacts to `AutoMovieKinematicsMassSupport` (linear program) only on dynamic active queries; zero pose solves or physics simulations run.
- Decomposition: reviewed and applied. Separates interval activity checks (`holdsAt`), collision-free statement address indexing (`loadStatement`, guarded by `repeated statement occurrences with the same address path and different passes resolve distinctly`), and bearing computation (`prepareBearingMeasure`).
- Bounds: reviewed and applied. Distinguishes inactive (`null`) from unresolved (`unknown` with address) and tracks left/right limits across events and impacts (`a dynamic load follows the played side through events, frame reads and seeks`).
- Simplification: reviewed and applied. Caches resolved occurrence indices in `occurrences` and reuses stationary phase loads via `standingLoads`, deferring `activeReader` initialization until the first active relation read as required by `AutoMovieKinematicsLoadReading.test.ts` (`only an active relation needs bearing work on %i reads`) so inactive reads do zero bearing preparation.
- Approximation: reviewed and not applicable. Exact instantaneous equilibrium evaluation from compiled motion curves and contact areas.

The prepared instant reader previously passed an eagerly prepared bounded solver to the support calculation. The getter in [prepareBearingMeasure](../../src/internal/motion-measuring/prepareBearingMeasure.ts) now supplies one solver on first bounded demand and none for missing contacts or a zero resultant. These counts still need a separate construction control.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Shares reader-scoped `context`, `measure`, `occurrences`, and stationary `standingLoads` across repeated reads once an active relation is queried, with no global cache or `WeakMap`, and returns fresh vector objects per read. `src/services/AutoMovieKinematicsLoadReading.test.ts` (`stationary phase loads reuse the prepared weight and keep each side and returned vector independent`) verifies zero link-mass re-reads across 24 stationary queries, dynamic impact invalidation (`reads > before`), and bit-for-bit restore parity against fresh `prepare` and single-shot `read` calls (previously passed).

The prepared instant reader depends on the revised [phase reader](../../src/internal/mass-movement/preparePhaseContacts.ts). Repeat fresh comparisons after a gravity edit and restoration, including both limits of a cut and first-read preparation counts. Independent proof and current CI remain pending.

- satisfied: false

# src/services/AutoMovieKinematicsLoadReading.ts#AutoMovieKinematicsLoadReading.over

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Finds the first second inside an interval at which a motion relation's bearing force magnitude exceeds `most`, returning `{ second, missing }` (`src/internal/motion-measuring/findLoadOver.ts`). General across arbitrary rigs, relations, and time tolerances (`src/services/AutoMovieKinematicsLoadReading.test.ts`, `FOUR_LEGGED_RIG` + `GROUND_RIG` stationary, dynamic, and cut-crossing overloads), delegating bearing evaluation to `prepareBearingMeasure` and `@automovie/geometry` (`AutoMovieGeometryVector3.length`) with zero pose solves. Earlier local and package checks passed (935/935 Kinematics files, 6,391/6,391 tests).

The one-shot interval search can consume the revised [bearing measurement](../../src/internal/motion-measuring/prepareBearingMeasure.ts). It now reports an open measurement before dividing by a nonpositive group mass. The earlier results predate this change. Recheck `src/services/AutoMovieKinematicsLoadReading.test.ts#a crossing between adjacent seconds is visible on either side of a cut without a stalled midpoint`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns early without creating `IMeasureContext` when the relation index is out of range or `!(start < end)` (`only an active relation needs bearing work on %i reads`), and skips cut scanning entirely when `hasStandingLoads` proves the force constant over `[start, end]` (`a stationary overload needs no cut scan for %i force bounds` asserts `stationary === 0` and `a stationary load is weighed once for each search, condition, range and trace`).
- Direct calculation: reviewed and applied. Precomputes non-fixed frame bodies (`aBodies`, `bBodies`) once before scanning and evaluates stationary loads at `start` alone.
- Solving: reviewed and applied. Uses 1D bisection between `below` and `above` only when a crossing is detected, stopping at `tolerance.time` or adjacent binary64 floats (`!(below < middle && middle < above)`, verified by `a crossing between adjacent seconds is visible on either side of a cut without a stalled midpoint`).
- Decomposition: reviewed and applied. Restricts cut collection (`cutBodies`) to bodies referenced by the relation's two frames and tests interior cuts on both `"left"` and `"right"` sides.
- Bounds: reviewed and applied. Clips query to `relation.interval`, stops at the first exceeding bracket, and returns explicit `missing` strings when a relation or load is unresolved.
- Simplification: reviewed and applied. Hoists `aBodies`/`bBodies` and `measure` outside the scan/bisection loops, and sibling `AutoMovieKinematicsLoadReading.prepare(props).over(query)` shares `ILoadSearch` (`context`, `measure`, and `standing` cache) across repeated bound queries (`one standing force answers %i changing bounds across a gravity edit and undo`, `preparations === 1` across `N = 8, 16`, previously passed).
- Approximation: reviewed and not applicable. Performs zero curve fitting or surrogate interpolation; evaluates exact equilibrium bearing forces via `prepareBearingMeasure` on its documented scan points (`seenSeconds`: cuts, span midpoints, and drawn pictures) and bisects detected crossings to `tolerance.time` or adjacent binary64 floats (`19/19` previously passed).

The one-shot interval search previously passed an eagerly prepared bounded solver to the support calculation. The getter in [prepareBearingMeasure](../../src/internal/motion-measuring/prepareBearingMeasure.ts) now supplies one solver on first bounded demand and none for missing contacts or a zero resultant. These counts still need a separate construction control.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Uses no global cache or `WeakMap`, shares `prepareBearingMeasure` internally across all samples of one `over` call, and shares `findLoadOver(props, search)` with sibling `AutoMovieKinematicsLoadReading.prepare(props).over(query)` for multi-bound reuse (`context`, `measure`, and proved standing forces cached in caller-scoped `ILoadSearch`). `AutoMovieKinematicsLoadReading.test.ts` (`one standing force answers %i changing bounds across a gravity edit and undo`, `a stationary overload needs no cut scan for %i force bounds`) verifies `preparations === 0` on inactive intervals, `preparations === 1` across `N = 8, 16` changing bounds, gravity edit and undo parity against single-shot `over`, and zero playback solves.

The one-shot interval search depends on the revised [phase reader](../../src/internal/mass-movement/preparePhaseContacts.ts). Repeat fresh comparisons after a gravity edit and restoration, including both limits of a cut and first-read preparation counts. Independent proof and current CI remain pending.

- satisfied: false

# src/services/AutoMovieKinematicsLoadReading.ts#AutoMovieKinematicsLoadReading.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Creates a reusable `IReader` for querying relation loads across timestamps on one compiled motion (`src/internal/motion-measuring/prepareRelationLoads.ts`). General across all rigs and motion relations (`src/services/AutoMovieKinematicsLoadReading.test.ts`, `AutoMovieKinematicsLoadReading.stance.test.ts`), delegating context, occurrence lookup, stationary detection, and bearing evaluation to `src/internal/motion-measuring/` with zero pose solves. Earlier local checks passed and the Kinematics suite passed 935/935 files, 6,391/6,391 tests.

The returned methods can consume the revised [bearing measurement](../../src/internal/motion-measuring/prepareBearingMeasure.ts). It now reports an open measurement before dividing by a nonpositive group mass. The earlier results predate this change. Recheck `src/services/AutoMovieKinematicsLoadReading.test.ts#prepare builds bearing preparation once across multiple timestamp reads`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns `{ read: () => [] }` immediately when `motion.relations.length === 0`, and performs zero staging/gravity/tolerance reads until an active relation timestamp is queried (`only an active relation needs bearing work on %i reads` asserts `cold === [0, 0, 0]`).
- Direct calculation: reviewed and applied. Wraps the lazy reader closure in O(1) at `prepare` time.
- Solving: reviewed and not applicable. Performs zero solves during `prepare`.
- Decomposition: reviewed and applied. Separates empty-relation fast path, inactive-timestamp fast path, stationary phase table (`standingLoads`), and dynamic per-timestamp evaluation.
- Bounds: reviewed and not applicable. No search or refinement runs inside `prepare`.
- Simplification: reviewed and applied. Deferring `activeReader` and `prepareBearingMeasure` to the first active `read()` satisfies the zero-work demand rule tested by `AutoMovieKinematicsLoadReading.test.ts` (`only an active relation needs bearing work on %i reads` asserts `cold === [0, 0, 0]` when no relation is active), then builds the bearing reader once for all subsequent reads (`phaseReads === 1`).
- Approximation: reviewed and not applicable. Exact reader preparation.

The returned methods previously passed an eagerly prepared bounded solver to the support calculation. The getter in [prepareBearingMeasure](../../src/internal/motion-measuring/prepareBearingMeasure.ts) now supplies one solver on first bounded demand and none for missing contacts or a zero resultant. These counts still need a separate construction control.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Builds reader-scoped bearing and stationary tables once on the first active read (preserving zero preparation on inactive reads per `AutoMovieKinematicsLoadReading.test.ts`) and reuses them across all subsequent timestamps with no global cache or `WeakMap`. `stationary phase loads reuse the prepared weight and keep each side and returned vector independent` verifies zero re-weighing across 24 stationary queries, dynamic impact invalidation, and exact restore parity (previously passed).

The returned methods depends on the revised [phase reader](../../src/internal/mass-movement/preparePhaseContacts.ts). Repeat fresh comparisons after a gravity edit and restoration, including both limits of a cut and first-read preparation counts. Independent proof and current CI remain pending.

- satisfied: false

# src/services/AutoMovieKinematicsLoadReading.ts#AutoMovieKinematicsLoadReading.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Evaluates the bearing load of every relation in a compiled motion at one `(second, side)` by delegating to `prepareRelationLoads(props, "instant").read(props.second, props.side)` (`src/internal/motion-measuring/readRelationLoads.ts`). General across unrelated rigs and stances (`src/services/AutoMovieKinematicsLoadReading.test.ts`, `AutoMovieKinematicsLoadReading.stance.test.ts`) with zero pose solves. Earlier local checks passed and the Kinematics suite passed 935/935 files, 6,391/6,391 tests.

The one-shot instant reader can consume the revised [bearing measurement](../../src/internal/motion-measuring/prepareBearingMeasure.ts). It now reports an open measurement before dividing by a nonpositive group mass. The earlier results predate this change. Recheck `src/services/AutoMovieKinematicsLoadReading.test.ts#a dynamic load follows the played side through events, frame reads and seeks`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Passes `demand = "instant"` so `standingLoads` phase-wide precomputation is skipped for single-shot queries, and skips context/bearing construction when no relation is active at `(second, side)` (`only an active relation needs bearing work on %i reads`).
- Direct calculation: reviewed and applied. Thin one-line delegation to `prepareRelationLoads(..., "instant")`.
- Solving: reviewed and applied. Delegates active bearing sharing to `AutoMovieKinematicsMassSupport` only for active known relations; zero pose solves or simulations run.
- Decomposition: reviewed and applied. Reuses `prepareRelationLoads` without duplicating relation indexing or bearing logic.
- Bounds: reviewed and applied. Distinguishes inactive (`null`) from unresolved (`unknown`).
- Simplification: reviewed and applied. Avoids stationary-phase precomputation overhead on single-timestamp reads; callers reading multiple timestamps use `prepare`.
- Approximation: reviewed and not applicable. Exact instantaneous equilibrium read matching `prepare().read(...)`.

The one-shot instant reader previously passed an eagerly prepared bounded solver to the support calculation. The getter in [prepareBearingMeasure](../../src/internal/motion-measuring/prepareBearingMeasure.ts) now supplies one solver on first bounded demand and none for missing contacts or a zero resultant. These counts still need a separate construction control.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `prepareRelationLoads` directly without duplicate logic and stores no global cache or `WeakMap`. Single-shot `read` skips phase-wide stationary preparation via `"instant"` mode while `prepare` serves multi-timestamp callers, and `stationary phase loads reuse the prepared weight and keep each side and returned vector independent` verifies exact parity with `prepare` across dynamic edits and restore (previously passed).

The one-shot instant reader depends on the revised [phase reader](../../src/internal/mass-movement/preparePhaseContacts.ts). Repeat fresh comparisons after a gravity edit and restoration, including both limits of a cut and first-read preparation counts. Independent proof and current CI remain pending.

- satisfied: false
