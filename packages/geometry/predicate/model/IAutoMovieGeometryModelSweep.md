# src/model/IAutoMovieGeometryModelSweep.ts#IAutoMovieGeometryModelSweep.tell

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`tell` declares the sweep's finding callback for reference or uncertain obstacles, recording the affected part and segments; it is supplied by the model sweep consumer during `src/internal/model-runtime/modelSweepGeometry.ts#modelSweepGeometry` and `src/internal/model-compiler/PART_SWEEP.ts` installation. It reports findings for every admitted part/path and computes no geometry or mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only reporting of a reference or uncertain finding is requested.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed by the callback contract.
- Coupling: Finding kind, path segments, reason and part id are coupled into one report so sweep consumers can locate the fault.
- Numerical decisions: No numeric measurement is computed; the caller supplies the reason.
- Approximation: Findings report uncertainty explicitly rather than hiding it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The sweep calls the callback as it resolves pieces/obstacles for the current transition; Geometry retains no cache through this callback.

- satisfied: true

# src/model/IAutoMovieGeometryModelSweep.ts#IAutoMovieGeometryModelSweep.pieces

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`pieces` declares the lazy resolution of transmission knots for a prepared model sweep, returning ordered moment records only when a readable obstacle requires them; it is implemented by the sweep geometry preparation in `src/internal/model-runtime/modelSweepGeometry.ts#modelSweepGeometry` and `src/internal/model-compiler/prepareSpanTargets.ts#prepareSpanTargets` supplies span data. It computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only transition moments and optional motions required by obstacles are resolved.
- Shape construction: No shape is constructed; geometry is borrowed from the prepared model reader.
- Spatial queries: No spatial query is performed until an obstacle asks for pieces; the callback is deferred until then.
- Coupling: The callback couples sweep transition endpoints and follower transmission laws so moments align with the obstacle clearance test.
- Numerical decisions: Knot phases and states use the model reader's binary64 sampling; infinite rates leave travel undecided as stated.
- Approximation: Sweep geometry borrows prepared readers and reports uncertain obstacles through findings instead of hiding unresolved rates.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The model sweep reuses prepared model readers, shapes and cores across states; `pieces` is resolved once on demand and its result retained in the returned moment array for that sweep. No hidden global cache exists.

- satisfied: true

# src/model/IAutoMovieGeometryModelSweep.ts#IAutoMovieGeometryModelSweep.pose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`pose` declares transforming prepared model geometry to one supplied state for sweep consumers, implemented by the sweep geometry preparation behind `src/internal/model-runtime/modelSweepGeometry.ts#modelSweepGeometry`. It covers any state and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the posed joints, shapes and shared cores for the state are produced.
- Shape construction: Posed shapes reuse the prepared reader and transform existing geometry per state rather than rebuilding meshes.
- Spatial queries: No spatial query is performed; pose evaluation composes link transforms for the state.
- Coupling: Joint frames, shapes and cores are coupled to the same state so all three views agree.
- Numerical decisions: Link transforms use binary64 kinematics from the model reader.
- Approximation: No additional approximation beyond the model's compiled geometry and pose representation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared reader's shapes and preparation are reused across poses, including shared cores, so unrelated branches are not visited; no hidden cache exists.

- satisfied: true

# src/model/IAutoMovieGeometryModelSweep.ts#IAutoMovieGeometryModelSweep.IMotion.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IMotion.at` declares evaluating the model at an absolute phase between supplied endpoints by applying the original transmission law, supplied by `src/internal/model-compiler/prepareSpanTargets.ts#prepareSpanTargets` when endpoint rows cannot be interpolated. It handles any admitted phase and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the evaluated model state at the requested phase is produced.
- Shape construction: No shape is constructed; joint/channel coordinates are evaluated from the transmission law.
- Spatial queries: No spatial query is performed.
- Coupling: Follower transmission laws and endpoint states are coupled so intermediate states follow the original motion.
- Numerical decisions: Phase evaluation uses the compiled law arithmetic in binary64; infinite coordinate rates remain undecided as reported by `rates`.
- Approximation: The motion law is evaluated exactly between endpoints; no interpolation fallback is substituted when the law is available.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call reads the prepared transmission law and evaluation callback with no extra cached state beyond the sweep's prepared plan.

- satisfied: true

# src/model/IAutoMovieGeometryModelSweep.ts#IAutoMovieGeometryModelSweep.IPose.joint

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IPose.joint` declares reading a joint's model-space transform in one posed sweep state, implemented by the sweep geometry closure from `src/internal/model-runtime/modelSweepGeometry.ts#modelSweepGeometry`. It serves every joint identifier and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the joint frame at the pose is returned.
- Shape construction: No shape is constructed; the prepared state's link transforms are read.
- Spatial queries: No spatial query is performed.
- Coupling: Joint frame lookup uses the same state link transforms as posed shapes.
- Numerical decisions: Frames are binary64 transforms computed by the model reader.
- Approximation: No approximation beyond the model's kinematic representation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The pose object retains the state's computed joint frames and reuses them across repeated reads during the sweep; no hidden cache exists.

- satisfied: true

# src/model/IAutoMovieGeometryModelSweep.ts#IAutoMovieGeometryModelSweep.IPose.shapes

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IPose.shapes` declares reading posed physical shapes for one drawing ordinal in a posed sweep state, implemented by the sweep geometry closure from `src/internal/model-runtime/modelSweepGeometry.ts#modelSweepGeometry`. It handles every component index and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the placed physical shapes for that ordinal at the pose are returned.
- Shape construction: Shapes are transformed from the component's prepared geometry using posed link frames; no new solid model is built.
- Spatial queries: No spatial query is performed; lookup is by ordinal.
- Coupling: Shapes use the same posed link frames as joints and cores so all sweep views agree.
- Numerical decisions: Placement uses binary64 rigid transforms; invalid ordinals are caller-excluded by the sweep contract.
- Approximation: No extra approximation beyond the model's prepared shape representation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepared shape sources and pose transforms are reused across reads of the same pose, and shared cores are cached on the pose; no global cache exists.

- satisfied: true

# src/model/IAutoMovieGeometryModelSweep.ts#IAutoMovieGeometryModelSweep.IPose.cores

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IPose.cores` declares reading placed separation cores for one drawing ordinal at a pose, implemented by the sweep geometry closure from `src/internal/model-runtime/modelSweepGeometry.ts#modelSweepGeometry`. It reuses the reader's shape preparation across poses and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the placed separation cores for that ordinal at the pose are returned.
- Shape construction: Cores are derived from prepared convex shape supports and placed by the pose frame without rebuilding the source core.
- Spatial queries: No spatial query is performed; cores are the inputs for later separation tests.
- Coupling: Core placement shares the pose link frames with shapes so separation inputs match posed geometry.
- Numerical decisions: Core frames and supports are prepared and transformed in binary64.
- Approximation: Cores reflect the shape's convex decomposition or hull representation; no new approximation beyond separation core construction.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader's shape-preparation cores are shared across poses and placed once per pose; no hidden global cache exists.

- satisfied: true
