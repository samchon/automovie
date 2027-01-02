# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.identity

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`identity` constructs the identity frame literal `{position: {0,0,0}, rotation: (0,0,0,1)}`. It owns rigid frame construction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the identity frame is requested; constant-size literal.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Position and rotation are fixed by the identity definition.
- Numerical decisions: Exact zero and identity binary64 fields.
- Approximation: No approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh frame per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.turnPlaced

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`turnPlaced` forwards a packed frame, offset, direction sign and vector to `src/internal/surface-gap/turnPlaced.ts#turnPlaced`, writing rotated coordinates into `out`. It owns packed-frame direction rotation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only three rotated output scalars are requested; reads the packed position+quaternion frame at the given offset.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Packed frame quaternion and input vector are coupled in the rotation; translation is ignored and `out` may overlap placement.
- Numerical decisions: Binary64 quaternion rotation into `out` in `turnPlaced.ts`.
- Approximation: No approximation beyond binary64 rotation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; writes only the caller output, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.inverse

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`inverse` forwards a frame to `src/internal/rigid-transforms/rigidTransform.ts#inverse`, returning the inverse frame with renormalized rotation so `compose(frame)(inverse(frame))` is identity. It owns rigid frame inversion in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One inverse frame is requested; conjugate rotation, rotated negated translation and normalization.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Rotation inverse and translation inverse are coupled consistently; renormalization applies to rotation.
- Numerical decisions: Binary64 quaternion/vector arithmetic in `rigidTransform.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh frame per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.prepareCompose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareCompose` forwards a parent frame to `src/internal/rigid-transforms/rigidTransform.ts#prepareCompose`, returning a reader for `parent · local` with renormalized rotation. It owns reusable rigid composition in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One reusable composer is requested; parent snapshot once, each local read costs one composition.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Parent rotation/translation and local position/rotation are coupled; reader output rotation is renormalized.
- Numerical decisions: Binary64 composition in `rigidTransform.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The reader snapshots the parent once and reuses it across local reads; no global or input-attached cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.prepareRelative

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareRelative` forwards a parent frame to `src/internal/rigid-transforms/rigidTransform.ts#prepareRelative`, returning a reader for `parent^-1 · world` with renormalized rotation. It owns reusable relative frame reads in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One reusable relative reader is requested; parent snapshot once, each world read performs inverse-compose.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Parent inverse and world frame are coupled so it inverts `prepareCompose` as documented.
- Numerical decisions: Binary64 inverse composition in `rigidTransform.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The reader snapshots the parent once and reuses its inverse across world reads; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.preparePoint

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`preparePoint` forwards a frame to `src/internal/rigid-transforms/rigidTransform.ts#preparePoint`, returning a reader for `position + rotation * local` in metres. It owns reusable rigid point mapping in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One reusable point mapper is requested; frame snapshot once, each local point costs one rotation+translation.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Frame rotation/translation and local point are coupled by the rigid map.
- Numerical decisions: Binary64 rotation/translation in `rigidTransform.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The reader snapshots the frame once and reuses it for every point read; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.prepareLocalPoint

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareLocalPoint` forwards a frame to `src/internal/rigid-transforms/rigidTransform.ts#prepareLocalPoint`, returning the inverse point mapper of `preparePoint`. It owns reusable inverse point mapping in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One reusable local-point reader is requested; frame snapshot once, each world point subtracts translation then inverse-rotates.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Translation subtraction and inverse rotation are coupled so it inverts `preparePoint`.
- Numerical decisions: Binary64 arithmetic in `rigidTransform.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The reader snapshots the frame once and reuses the inverse across reads; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.prepareDirection

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareDirection` forwards a frame to `src/internal/rigid-transforms/rigidTransform.ts#prepareDirection`, returning a reader rotating local directions into the parent frame without translation. It owns reusable frame direction mapping in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One reusable direction mapper is requested; rotation snapshotted, each read rotates once.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Frame rotation and local direction are coupled; translation is excluded by definition.
- Numerical decisions: Binary64 quaternion rotation in `rigidTransform.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The reader snapshots rotation once and reuses it across reads; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.prepareLocalDirection

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareLocalDirection` forwards a frame to `src/internal/rigid-transforms/rigidTransform.ts#prepareLocalDirection`, returning the inverse direction rotation reader. It owns reusable inverse direction mapping in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One reusable inverse direction reader is requested; inverse rotation snapshotted, each read rotates once.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Inverse frame rotation is coupled to the world direction so it inverts `prepareDirection`.
- Numerical decisions: Binary64 quaternion rotation in `rigidTransform.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The reader snapshots the inverse rotation once and reuses it across reads; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.prepareParent

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareParent` forwards a local frame to `src/internal/rigid-transforms/rigidTransform.ts#prepareParent`, returning a reader for `world · local^-1` with renormalized rotation. It owns carrier-parent solving in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One reusable parent reader is requested; local snapshot/inverse once, each world read composes.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Local inverse and world frame are coupled so `compose(parent(world))(local)=world` as documented.
- Numerical decisions: Binary64 inverse/compose in `rigidTransform.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The reader snapshots the local inverse once and reuses it across world reads; no global cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.blend

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`blend` forwards frames and weights to `src/internal/rigid-transforms/rigidTransform.ts#blend`, returning the dual-quaternion blended frame. It owns rigid frame blending in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One blended frame is requested; sums weighted translation/quaternion parts over the frame list.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Weights and frames are coupled through dual-quaternion normalization/blending; at least one frame and non-all-zero nonnegative weights are required.
- Numerical decisions: Binary64 dual-quaternion arithmetic in `rigidTransform.ts`.
- Approximation: Blending is the defined dual-quaternion construction producing no shear or shrink; no additional approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh frame per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.bone

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`bone` forwards a resolved bone's world position and rotation to `src/internal/rigid-transforms/rigidTransform.ts#bone`, returning a frame whose position and rotation are the bone's own records. It owns resolved-bone frame adaptation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the frame wrapper is requested; constant-size reference binding.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: Position and rotation references are coupled to the bone's reported world fields without copying as documented.
- Numerical decisions: Exact field projection, no arithmetic.
- Approximation: No approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh wrapper record per call referencing the bone's actual records, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.composeRootPivot

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`composeRootPivot` forwards root pose, external transform and bind pivot to `src/internal/rigid-transforms/composeRootPivot.ts#composeRootPivot`, returning the exact composed root pose about the pivot. It owns pivot-aware root pose composition in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One composed root frame is requested; quaternion product and several vector operations.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; no spatial search is used.
- Coupling: External rotation/translation, root pose and pivot offset are coupled in `R'=R_ext R`, `t'=R_ext(t+j)-j+t_ext`.
- Numerical decisions: Binary64 arithmetic in `composeRootPivot.ts`.
- Approximation: Exact algebraic composition in binary64; no approximation beyond rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh frame per call, no cache.
- satisfied: true
