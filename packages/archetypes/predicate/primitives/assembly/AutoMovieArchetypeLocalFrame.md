# src/primitives/assembly/AutoMovieArchetypeLocalFrame.ts#AutoMovieArchetypeLocalFrame.turns

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`turns` delegates once to `src/internal/primitives/local-frame/declareTurns.ts#declareTurns`, returning the interface `{ type: "turns", xyz, turns }` value with the authored origin and turn list unchanged. The public file imports only `@automovie/interface` and its own `src/internal/primitives/local-frame/` helpers; the helper imports the public namespace for types and the interface, and performs no quaternion algebra, trig or normalization.

The compiler turns the authored rotations into a unit quaternion in `packages/geometry/src/internal/part-model/partFrameToTransform.ts#partFrameToTransform`; `assemblePartModel.ts` resolves the resulting port frame and any sibling aim target. The builder keeps symbolic coordinates and turn angles as interface-bound expressions.

`src/primitives/assembly/local-frame.test.ts#local frame turns, facing, aim and quaternion place and orient ports` checks the 90-degree turn origin and axis directions, and `src/primitives/assembly/local-frame.test.ts#local frame keeps symbolic coordinates and turn angles for the compiler` checks draw-bound x and angle. These cases are written but not executed here.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeLocalFrame.ts#AutoMovieArchetypeLocalFrame.facing

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`facing` calls only `src/internal/primitives/local-frame/declareFacing.ts#declareFacing`. It emits `{ type: "facing", xyz, out }` and adds `along` only when the caller stated it; the origin, outward direction, along direction or aim reference pass unchanged. No vector cross product, normalization or fallback frame is computed in Archetypes.

`packages/geometry/src/internal/part-model/partFrameToTransform.ts#partFrameToTransform` builds the orthonormal transform from the two directions and reports degenerate directions; `assemblePartModel.ts` resolves aim references through its local and assembly aim resolvers. The public wrapper uses only the interface and its own helper.

`src/primitives/assembly/local-frame.test.ts#local frame turns, facing, aim and quaternion place and orient ports` checks the `+Y` outward and `+X` along directions of a compiled port. The case is written for CI, not run in this review.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeLocalFrame.ts#AutoMovieArchetypeLocalFrame.aim

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`aim` delegates once to `src/internal/primitives/local-frame/declareAim.ts#declareAim`, returning the interface reference `{ to }` without looking up the named sibling, reference or path. Missing or coincident targets therefore reach the compiler as authored references and produce its findings. The wrapper imports only the interface and its own helper.

`packages/geometry/src/internal/part-model/assemblePartModel.ts` resolves local and assembly aim targets through its `resolveLocalAim` and `resolveAssemblyAim` callbacks passed to `partFrameToTransform.ts`; no position is precomputed in this package.

`src/primitives/assembly/local-frame.test.ts#local frame turns, facing, aim and quaternion place and orient ports` aims a facing port at a sibling port and observes its `+Y` along that direction. The test is written but unexecuted here.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeLocalFrame.ts#AutoMovieArchetypeLocalFrame.quaternion

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`quaternion` calls only `src/internal/primitives/local-frame/declareQuaternion.ts#declareQuaternion`, returning `{ xyz, xyzw }` with the authored origin and four quaternion components unchanged. It does not normalize or validate the quaternion, and contains no math or fallback orientation.

Quaternion validation and transform construction belong to `packages/geometry/src/internal/part-model/partFrameToTransform.ts#partFrameToTransform` and its `normalizeQuaternion` helper, used by `assemblePartModel.ts` when compiling a port. `src/primitives/assembly/local-frame.test.ts#local frame turns, facing, aim and quaternion place and orient ports` checks an identity target and a quarter-roll orientation. This written case has not been run here.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeLocalFrame.ts#AutoMovieArchetypeLocalFrame.port

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`port` delegates once to `src/internal/primitives/local-frame/declarePort.ts#declarePort`. The authored frame and optional radial fit pass unchanged; an omitted accepted direction takes the documented `both` value, matching the interface contract's accepted direction vocabulary rather than repairing an authored value. No frame placement, fit clearance check or radial solver runs here.

`packages/geometry/src/internal/part-model/assemblePartModel.ts` resolves the port frame and its `edgeRun` consumer, while part binding in `packages/geometry/src/internal/part-model/bindPartSpaceQuantities.ts` and the compiler expose port data; joins and fit checks are evaluated by the compiler/Geometry outside this primitive. Public JSDoc states the omitted `accepts` default.

`src/primitives/assembly/local-frame.test.ts#local frame turns, facing, aim and quaternion place and orient ports` compiles ports built by `port` and checks that the explicit `support` acceptance, radial fit and omitted-acceptance default are retained on the declaration. The case is written, not run.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeLocalFrame.ts#AutoMovieArchetypeLocalFrame.projectBounds

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`projectBounds` calls only `src/internal/primitives/local-frame/declareProjectBounds.ts#declareProjectBounds`, returning `{ type: "bounds", align }` with the authored per-axis choices untouched. It does not inspect the shape bounds or choose a side locally.

`packages/geometry/src/internal/part-model/assemblePartModel.ts` dispatches the port projection and calls `projectPartLeafBounds` to place the origin while keeping the frame orientation; shape bounds are measured there. `src/primitives/assembly/local-frame.test.ts#local frame projections place ports on bounds, farthest point and rays` checks the `max/center/min` origin on a compiled box. This case is unexecuted in this review.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeLocalFrame.ts#AutoMovieArchetypeLocalFrame.projectFarthest

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`projectFarthest` delegates once to `src/internal/primitives/local-frame/declareProjectFarthest.ts#declareProjectFarthest`, returning `{ type: "farthest", toward }`. The direction tuple is neither normalized nor used to select a point in Archetypes.

`packages/geometry/src/internal/part-model/assemblePartModel.ts` handles the projection by calling `projectPartLeafOrigin` on the physical leaf forms, which finds the farthest point deterministically in Geometry. `src/primitives/assembly/local-frame.test.ts#local frame projections place ports on bounds, farthest point and rays` checks a box corner selected by a diagonal direction. The written test has not run here.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeLocalFrame.ts#AutoMovieArchetypeLocalFrame.projectRay

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`projectRay` calls only `src/internal/primitives/local-frame/declareProjectRay.ts#declareProjectRay`. It passes the ray type and direction through and includes `normalOffset`, `offset` and `normal` only when authored; it performs no ray cast, hit selection, offset accumulation or normal calculation.

`packages/geometry/src/internal/part-model/assemblePartModel.ts` dispatches the projection to `projectPartLeafOrigin`, which casts against the leaf solids and applies the stated shifts; no hit is approximated here. `src/primitives/assembly/local-frame.test.ts#local frame projections place ports on bounds, farthest point and rays` compiles an entry ray with normal and leaf shifts and an exit ray with normal orientation. The case is written for CI and not executed here.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeLocalFrame.ts#AutoMovieArchetypeLocalFrame.projectArc

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`projectArc` delegates once to `src/internal/primitives/local-frame/declareProjectArc.ts#declareProjectArc`, returning `{ type: "arc", arc, angle }` with the arc ordinal and angle unchanged. It evaluates no elliptic position, tangent or normal locally.

`packages/geometry/src/internal/part-model/assemblePartModel.ts` checks the path shape and calls `arcStation` to compute the station frame from the path arc. `src/primitives/assembly/local-frame.test.ts#local frame projections place ports on arcs, edges and along stations` checks the 45-degree point and outward `+Y` of a circular arc. This written case is not run here.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeLocalFrame.ts#AutoMovieArchetypeLocalFrame.projectEdge

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`projectEdge` calls only `src/internal/primitives/local-frame/declareProjectEdge.ts#declareProjectEdge`, returning `{ type: "edge", edge, at }` with `axes` added only when authored. It does not evaluate the edge endpoints, mid-depth or outward normal.

`packages/geometry/src/internal/part-model/assemblePartModel.ts` requires a straight extrusion and calls `extrusionEdge`, which supplies the station axes or leaf axes according to `axes`; no geometric work occurs in the primitive. `src/primitives/assembly/local-frame.test.ts#local frame projections place ports on arcs, edges and along stations` checks the bottom-edge midpoint, outward `+Y` and ring-order `+X` on a compiled extrusion. The case is unexecuted here.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeLocalFrame.ts#AutoMovieArchetypeLocalFrame.projectAlong

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`projectAlong` delegates once to `src/internal/primitives/local-frame/declareProjectAlong.ts#declareProjectAlong`, returning `{ type: "along", fraction }` and including `axis` only when stated. The fraction and axis are passed unchanged, including out-of-range fractions; the builder performs no interpolation, tangent computation or clamping.

`packages/geometry/src/internal/part-model/assemblePartModel.ts` dispatches `type === "along"` to `alongStation`, which reads the shape centreline, validates the fraction and computes the tangent/normal/binormal frame in Geometry. `src/primitives/assembly/local-frame.test.ts#local frame projections place ports on arcs, edges and along stations` checks quarter and three-quarter stations of a tube with tangent and normal axes; `src/primitives/assembly/local-frame.test.ts#local frame passes faulty projection inputs to compiler findings` checks that fraction `1.5` produces a compiler finding, omits the faulty port and leaves the base and valid sibling port. These cases are written but not run here.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeLocalFrame.ts#AutoMovieArchetypeLocalFrame.mirrorSides

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`mirrorSides` delegates once to `src/internal/primitives/local-frame/declareMirrorSides.ts#declareMirrorSides`. It names the paired parts in both directions, maps each authored opposed factor and offset into the symmetry value list, and emits the reverse offset `-factor * offset` so the mirror map is an involution; it also carries the stated conditions, `sameParts` and `enabled` references unchanged. The inverse offset is the map law of the declared symmetry, not a geometric calculation, solver, tolerance or fallback. The implementation does not read or place bodies and imports only the interface and its public namespace type.

Declaration efficiency is preserved by stating each pair and coordinate once, deduplicating descriptors by coordinate and axis, and letting the compiler expand repeated uses. Geometry's `packages/geometry/src/internal/part-model/stateAssemblyRig.ts#symmetry` binds symmetry values and extends the rig maps, and the compiler's model products publish the resulting rig.

The five `src/primitives/assembly/local-frame.test.ts` mirror cases cover: `local frame mirrorSides maps opposed wheels both ways across its plane`, `local frame mirrorSides offsets pedals both ways and combines with opposed`, `local frame mirrorSides conditions filter one coordinate pair and keep the other`, `local frame mirrorSides reports a missing name and keeps the other pair`, and `local frame mirrorSides sets the stated axis as mirror plane normal`. They are written tests and have not been executed here.

- satisfied: true
