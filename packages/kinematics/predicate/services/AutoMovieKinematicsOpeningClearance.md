# src/services/AutoMovieKinematicsOpeningClearance.ts#AutoMovieKinematicsOpeningClearance.IProps.bounds

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IProps.bounds` is a caller-supplied Geometry physical-shape bounds evaluator used by `prepareOpeningClearance` only to size obstacle solids for clearance proof. It is a geometric callback; Kinematics performs no mass, gravity, equilibrium or simulation work in this type.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: The callback is queried only for solids needed to compute obstacle extents, with extents cached per solid list.
- Direct calculation: Extent uses the callback's bound directly in `solidExtent`/`extent`.
- Solving: No solve or simulation is implemented here; Physics receives the resulting bounds later.
- Decomposition: Asked per solid and consolidated by minimum extent over a rest list.
- Bounds: The returned bounds provide the solid extent; when no bound exists `solidExtent` handles it as the clearance preparation path specifies.
- Simplification: The prepared closure caches the minimum extent per solid list (`extents` Map).
- Approximation: Uses the caller's certified geometry bounds directly; no additional approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The callback is cached indirectly as obstacle extents in the explicit `prepare()` closure, scoped to that playback preparation and not global.

- satisfied: true

# src/services/AutoMovieKinematicsOpeningClearance.ts#AutoMovieKinematicsOpeningClearance.IProps.report

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IProps.report` is a caller-supplied error-location factory used to attach caller context to travel/shape preparation failures. It performs no physics, mass, gravity or simulation computation and is generic over callers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Called only when a preparation error is reported; zero physics work is introduced by the callback.
- Direct calculation: It maps an error issue directly to a located `IAutoMovieError`.
- Solving: No solver or simulation.
- Decomposition: One error issue per call, preserving error order.
- Bounds: Does not alter error value/tolerance semantics; only attaches location.
- Simplification: Reuses caller location logic instead of duplicating it in Kinematics.
- Approximation: Exact error pass-through.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The factory is invoked per reported failure and retains no Kinematics state; repeated calls are independent.

- satisfied: true

# src/services/AutoMovieKinematicsOpeningClearance.ts#AutoMovieKinematicsOpeningClearance.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` returns `prepareOpeningClearance` (`src/internal/opening-clearance/prepareOpeningClearance.ts`), which prepares per-playback obstacle extents and Physics clearance proofs through `provePairs` and `AutoMoviePhysicsClearancePreparing`/`AutoMoviePhysicsClearanceProof`. It is an explicitly requested planar opening clearance query, delegates continuous proof to the public Physics root, and performs no mass, gravity, equilibrium or automatic collision response.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Nothing is read until an admitted opening is requested; extents measure only the listed rests and path slices are built lazily; zero excluded physics work runs.
- Direct calculation: Travel is prepared by `AutoMovieKinematicsLinkTravel.prepare` directly from the motion; obstructions are proven by Physics `provePairs`.
- Solving: No pose or motion coordinate is solved; clearance is a geometric proof via Physics, not dynamics simulation or fallback.
- Decomposition: Time is split at holder changes and jumps (`parts`, `holdings`, `travel`); each steady interval proves traveler-blocker pairs separately.
- Bounds: Clearance gap uses `clearanceSlacks`, the min solid extent and `RESOLUTION`; blocked/undecided pieces are reported with interval bounds, and failures return no admission rather than widening gap.
- Simplification: Extents cache by rest solid list; the `path.travel` slice list is reused only while motion/from/to/bodies match, and each slice is prepared once.
- Approximation: Physics proves continuous clearance with stated resolution/gap; unproved pieces remain `undecided`/`errors`, never silently accepted.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepare` returns an explicit per-playback closure owning `extents`, `solids`, `proof` and the current `path` travel slices. A change of motion, interval or asked bodies resets `path`; reused path slices are only from the same playback, and there is no global cache.

- satisfied: true
