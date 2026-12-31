# src/primitives/assembly/AutoMovieArchetypeLocalFrame.ts#AutoMovieArchetypeLocalFrame.turns

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`turns` delegates once to `src/internal/primitives/local-frame/declareTurns.ts#declareTurns`, returning `{ type: "turns", xyz, turns }` with the authored origin and turn list unchanged. The public file imports only `@automovie/interface` and its own `src/internal/primitives/local-frame/` helpers, performing no quaternion algebra, trigonometry or normalization. `packages/geometry/src/internal/part-model/partFrameToTransform.ts#partFrameToTransform` converts authored rotations into unit quaternions, and `packages/geometry/src/internal/part-model/assemblePartModel.ts` resolves the port frame and any sibling aim target.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeLocalFrame.ts#AutoMovieArchetypeLocalFrame.facing

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`facing` delegates once to `src/internal/primitives/local-frame/declareFacing.ts#declareFacing`, emitting `{ type: "facing", xyz, out }` and adding `along` only when stated. Origin, outward direction, along direction and aim references pass unchanged with no cross product, normalization or fallback frame. `packages/geometry/src/internal/part-model/partFrameToTransform.ts#partFrameToTransform` builds the orthonormal transform and reports degenerate directions, while `packages/geometry/src/internal/part-model/assemblePartModel.ts` resolves aim references.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeLocalFrame.ts#AutoMovieArchetypeLocalFrame.aim

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`aim` delegates once to `src/internal/primitives/local-frame/declareAim.ts#declareAim`, returning `{ to }` without resolving the named sibling, reference or path. Missing or coincident targets reach the compiler unchanged for findings. `packages/geometry/src/internal/part-model/assemblePartModel.ts` resolves local and assembly aim targets through `resolveLocalAim` and `resolveAssemblyAim` passed to `partFrameToTransform.ts`.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeLocalFrame.ts#AutoMovieArchetypeLocalFrame.quaternion

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`quaternion` delegates once to `src/internal/primitives/local-frame/declareQuaternion.ts#declareQuaternion`, returning `{ xyz, xyzw }` with the authored origin and four quaternion components unchanged. It performs no normalization, validation or fallback orientation. `packages/geometry/src/internal/part-model/partFrameToTransform.ts#partFrameToTransform` and `normalizeQuaternion` validate and construct transforms when compiling a port.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeLocalFrame.ts#AutoMovieArchetypeLocalFrame.port

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`port` delegates once to `src/internal/primitives/local-frame/declarePort.ts#declarePort`. The authored frame and optional radial fit pass unchanged; an omitted accepted direction takes the documented `both` vocabulary value without altering any authored input. No frame placement, fit clearance check or radial solver runs here. `packages/geometry/src/internal/part-model/assemblePartModel.ts` resolves port frames and `packages/geometry/src/internal/part-model/bindPartSpaceQuantities.ts` binds port data; joins and fit checks belong to `@automovie/geometry` and `@automovie/compiler`.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeLocalFrame.ts#AutoMovieArchetypeLocalFrame.projectBounds

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`projectBounds` delegates once to `src/internal/primitives/local-frame/declareProjectBounds.ts#declareProjectBounds`, returning `{ type: "bounds", align }` with authored per-axis choices untouched. It neither reads shape bounds nor selects a side locally. `packages/geometry/src/internal/part-model/assemblePartModel.ts` dispatches the projection to `projectPartLeafBounds` to place the origin while keeping frame orientation.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeLocalFrame.ts#AutoMovieArchetypeLocalFrame.projectFarthest

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`projectFarthest` delegates once to `src/internal/primitives/local-frame/declareProjectFarthest.ts#declareProjectFarthest`, returning `{ type: "farthest", toward }`. The direction tuple is neither normalized nor evaluated locally. `packages/geometry/src/internal/part-model/assemblePartModel.ts` dispatches the projection to `projectPartLeafOrigin` over physical leaf forms in `@automovie/geometry`.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeLocalFrame.ts#AutoMovieArchetypeLocalFrame.projectRay

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`projectRay` delegates once to `src/internal/primitives/local-frame/declareProjectRay.ts#declareProjectRay`, forwarding the ray type and direction and including `normalOffset`, `offset` and `normal` only when authored. It performs no ray cast, hit selection, offset accumulation or normal calculation. `packages/geometry/src/internal/part-model/assemblePartModel.ts` dispatches the projection to `projectPartLeafOrigin`, which casts against leaf solids and applies stated shifts.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeLocalFrame.ts#AutoMovieArchetypeLocalFrame.projectArc

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`projectArc` delegates once to `src/internal/primitives/local-frame/declareProjectArc.ts#declareProjectArc`, returning `{ type: "arc", arc, angle }` with the arc ordinal and angle unchanged. It evaluates no elliptic position, tangent or normal locally. `packages/geometry/src/internal/part-model/assemblePartModel.ts` checks the path shape and calls `arcStation` to compute the station frame.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeLocalFrame.ts#AutoMovieArchetypeLocalFrame.projectEdge

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`projectEdge` delegates once to `src/internal/primitives/local-frame/declareProjectEdge.ts#declareProjectEdge`, returning `{ type: "edge", edge, at }` with `axes` added only when authored. It evaluates no edge endpoints, mid-depth or outward normal locally. `packages/geometry/src/internal/part-model/assemblePartModel.ts` requires a straight extrusion and calls `extrusionEdge` to supply station or leaf axes.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeLocalFrame.ts#AutoMovieArchetypeLocalFrame.projectAlong

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`projectAlong` delegates once to `src/internal/primitives/local-frame/declareProjectAlong.ts#declareProjectAlong`, returning `{ type: "along", fraction }` and including `axis` only when stated. Fractions and axes pass unchanged, including out-of-range fractions, with no interpolation, tangent computation or clamping. `packages/geometry/src/internal/part-model/assemblePartModel.ts` dispatches `type === "along"` to `alongStation`, which reads the centreline, validates the fraction and computes the station frame.

- satisfied: true

# src/primitives/assembly/AutoMovieArchetypeLocalFrame.ts#AutoMovieArchetypeLocalFrame.mirrorSides

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`mirrorSides` delegates once to `src/internal/primitives/local-frame/declareMirrorSides.ts#declareMirrorSides`. It records each paired part in both directions, maps authored opposed factors and offsets into the symmetry value list, emits the involution reverse offset `-factor * offset` and carries stated conditions, `sameParts` and `enabled` references unchanged. Each pair and coordinate is stated once and deduplicated by coordinate and axis. It reads or places no bodies and imports only `@automovie/interface` and its public namespace type. `packages/geometry/src/internal/part-model/stateAssemblyRig.ts#symmetry` binds symmetry values and extends rig maps.

- satisfied: true
