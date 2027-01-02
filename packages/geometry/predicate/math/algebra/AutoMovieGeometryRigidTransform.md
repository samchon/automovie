# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.identity

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the neutral rigid frame (no shift and the unit quaternion) in `src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.identity` as the identity element of `prepareCompose`, `inverse` and `prepareRelative` and as a neutral start frame for static queries and headless records. It returns only the position and rotation that `IAutoMovieRigidTransform` states, with no caller-, model- or part-specific rule; the zero shift and unit quaternion follow from the rigid-frame definition, and no motion compilation, clearance or simulation is performed here.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; returns only the requested position and rotation of the identity frame in one object literal, with no shape build, mass aggregation or query.
- Shape construction: Reviewed and inapplicable; the operation builds no shape or face.
- Spatial queries: Reviewed and inapplicable; the operation runs no spatial query or index.
- Coupling: Reviewed and inapplicable; the identity frame is a closed-form constant with no unknowns or solve.
- Numerical decisions: Reviewed; the result holds exact binary64 zeros and the exact unit quaternion `{ x: 0, y: 0, z: 0, w: 1 }`, with no arithmetic and no rounding decision.
- Approximation: Reviewed and inapplicable; the identity frame is exact.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches; direct evaluation returns a fresh frame record per call, so no caller can mutate shared state, and builds no spatial, loft, winding or skin index. Preparing anything for two constant numbers would cost more than the direct evaluation and is skipped.

- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.turnPlaced

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns zero-allocation direction rotation from a packed 7-float rigid placement (`[px, py, pz, qx, qy, qz, qw]`) in `src/internal/surface-gap/turnPlaced.ts`, serving surface-gap queries and packed rigid-frame consumers without allocating records. Earlier checks passed in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts` and `src/internal/surface-gap/sharedOperations.test.ts` (earlier result, 42/42 matched) for forward/inverse directions, non-zero frame offsets, `1e308` recovery, and aliased output buffers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `src/internal/surface-gap/turnPlaced.ts`; skips reading the three translation entries at `placed[at..at+2]` and writes directly into caller-owned `out[0..2]` with zero heap allocation on ordinary vectors.
- Shape construction: Reviewed and inapplicable; direction rotation only.
- Spatial queries: Reviewed and inapplicable; low-level frame helper used by spatial callers.
- Coupling: Reviewed and applied in closed form via direct cross-product quaternion rotation (`t = 2 * (q_v x v)`).
- Numerical decisions: Reviewed and previously verified in `src/internal/surface-gap/turnPlaced.ts` and `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts` (earlier result, 42/42 matched); delegates vectors exceeding `Number.MAX_VALUE / VECTOR_ROTATION_RESCALE` to `recoverVectorRotation`, recovering `{ -1e308, 0, MIN_VALUE }` without overflow while preserving left-to-right rounding order on ordinary inputs.
- Approximation: Reviewed and inapplicable; exact quaternion rotation formula.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches; operates directly on caller-owned packed `Float64Array` buffers without building any spatial, loft, winding, or skin index, verified for non-zero offset and aliased `out === placed` writes in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts` (earlier result, 42/42 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.inverse

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns rigid-frame inversion in `src/internal/rigid-transforms/rigidTransform/inverse.ts` for relative transforms, prop attachments, and kinematic chains across packages. `AutoMovieGeometryRigidTransform.test.ts` verifies `prepareCompose(world)(inverse(world)) === identity` and origin mapping across three axes and three scales. Earlier checks passed in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `src/internal/rigid-transforms/rigidTransform/inverse.ts`; calls `AutoMovieGeometryQuaternion.inverse(frame.rotation)` once without a redundant `normalize` wrapper and rotates `-frame.position`.
- Shape construction: Reviewed and inapplicable; rigid frame inversion.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form (`R^-1` and `-R^-1 * p`).
- Numerical decisions: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts` (earlier result, 42/42 matched); inherits extreme-scale normalization and vector-rotation overflow recovery from `AutoMovieGeometryQuaternion`, previously verified across scales `1e-3..1e3` and edit-and-undo parity.
- Approximation: Reviewed and inapplicable; exact rigid inverse.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches; builds no spatial, loft, winding, or skin index, returns a fresh frame record without redundant normalization, and satisfies edit-and-undo parity in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts` (earlier result, 42/42 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.prepareCompose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns prepared parent-child rigid-frame composition (`parent * local`) in `src/internal/rigid-transforms/rigidTransform/prepareCompose.ts` for attaching props, hands, and child nodes across Geometry, Kinematics, and Physics. `AutoMovieGeometryRigidTransform.test.ts` checks world composition against independent coordinates across three axes and scales `1e-3..1e3`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed; computes only the composed `position` and renormalized `rotation`, though `add(parent.position, rotateVector(...))` allocates a temporary rotated vector and `normalize(multiply(...))` allocates an intermediate unnormalized quaternion on every call.
- Shape construction: Reviewed and inapplicable; rigid-frame composition.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form without solving.
- Numerical decisions: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts` (earlier result, 42/42 matched); renormalizes composed rotation to bound unit-length drift across chains and inherits `rotateVector` overflow recovery across scales `1e-3..1e3`.
- Approximation: Reviewed and inapplicable; exact rigid composition.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests with zero global, `WeakMap`, input-attached, or argument-passed caches; firsthand audit of `src/internal/rigid-transforms/rigidTransform/prepareCompose.ts` confirms no spatial, loft, winding, or skin index is built, and live-frame edit-and-undo parity matching fresh preparation is previously verified in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts` (earlier result, 42/42 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.prepareRelative

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns prepared relative-frame reading (`parent^-1 * world`) in `src/internal/rigid-transforms/rigidTransform/prepareRelative.ts` for expressing world targets in a parent bone or prop frame across packages. `AutoMovieGeometryRigidTransform.test.ts` tests recovery of `child` from `world` across axes and scales `1e-3..1e3`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; precomputes `inverse = Quaternion.inverse(parent.rotation)` once during preparation and reuses it across every `world` query, avoiding repeated rotation inversion per probe.
- Shape construction: Reviewed and inapplicable; rigid-frame transform.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts` (earlier result, 42/42 matched); renormalizes composed relative rotation and inherits `Quaternion.inverse` and `rotateVector` precision across axes and scales `1e-3..1e3`.
- Approximation: Reviewed and inapplicable; exact inverse-and-compose formula.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests with zero global, `WeakMap`, input-attached, or argument-passed caches; firsthand audit of `src/internal/rigid-transforms/rigidTransform/prepareRelative.ts` and getter counting in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts` (earlier result, 42/42 matched) confirm 1 `parent.rotation` inversion read during preparation and 0 rotation reads across 16 subsequent probes without rebuilding.

- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.preparePoint

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns mapping local points into a frame's parent (`position + rotation * local`) in `src/internal/rigid-transforms/rigidTransform/preparePoint.ts` across Geometry, Kinematics, and Physics. `AutoMovieGeometryRigidTransform.test.ts` checks point placement, live `frame.position` updates, output mutation isolation, and round-trips across scales `1e-3..1e3`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; mutates the freshly allocated rotated vector in place to add `frame.position`, avoiding a second vector allocation per point.
- Shape construction: Reviewed and inapplicable; point map.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts` (earlier result, 42/42 matched); inherits `rotateVector` overflow recovery and binary64 addition across scales `1e-3..1e3` and live-frame updates.
- Approximation: Reviewed and inapplicable; exact rigid point transform.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests with zero global, `WeakMap`, input-attached, or argument-passed caches; by tested contract (`src/math/algebra/AutoMovieGeometryRigidTransform.test.ts`, matched 42/42), reads live `frame.position` and `frame.rotation` without building any spatial index and satisfies edit-and-undo parity matching fresh preparation.

- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.prepareLocalPoint

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns mapping parent-space points into a frame's local coordinates (`rotation^-1 * (world - position)`) in `src/internal/rigid-transforms/rigidTransform/prepareLocalPoint.ts` across all packages. `AutoMovieGeometryRigidTransform.test.ts` verifies round-trips with `preparePoint` across axes and scales `1e-3..1e3`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; precomputes `inverse = Quaternion.inverse(frame.rotation)` once during preparation and reuses it across every point query, though `Vector3.subtract` allocates an intermediate vector per call.
- Shape construction: Reviewed and inapplicable; inverse point map.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts` (earlier result, 42/42 matched); inherits `Quaternion.inverse` and `rotateVector` accuracy across axes and scales `1e-3..1e3`.
- Approximation: Reviewed and inapplicable; exact inverse rigid point transform.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches; firsthand audit of `src/internal/rigid-transforms/rigidTransform/prepareLocalPoint.ts` and getter counting in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts` (earlier result, 42/42 matched) confirm 1 `frame.rotation` inversion read during preparation and 0 rotation reads across 16 subsequent point probes without rebuilding.

- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.prepareDirection

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns turning local directions into a frame's parent without applying translation in `src/internal/rigid-transforms/rigidTransform/prepareDirection.ts`. `AutoMovieGeometryRigidTransform.test.ts` verifies translation independence and round-trips with `prepareLocalDirection` across scales `1e-3..1e3`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; skips reading `frame.position` entirely and computes only `rotateVector(frame.rotation, local)`.
- Shape construction: Reviewed and inapplicable; direction rotation.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts` (earlier result, 42/42 matched); inherits `rotateVector` overflow recovery and length preservation across scales `1e-3..1e3`.
- Approximation: Reviewed and inapplicable; exact rotation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches; firsthand audit of `src/internal/rigid-transforms/rigidTransform/prepareDirection.ts` confirms no spatial index is built, and live-frame edit-and-undo parity matching fresh preparation is previously verified in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts` (earlier result, 42/42 matched).

- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.prepareLocalDirection

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns turning parent-space directions into a frame's local coordinates (`rotation^-1 * world`) in `src/internal/rigid-transforms/rigidTransform/prepareLocalDirection.ts`. `AutoMovieGeometryRigidTransform.test.ts` verifies round-trips with `prepareDirection` across axes and scales `1e-3..1e3`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; ignores `frame.position` and precomputes `Quaternion.inverse(frame.rotation)` once during preparation.
- Shape construction: Reviewed and inapplicable; inverse direction rotation.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts` (earlier result, 42/42 matched); inherits `Quaternion.inverse` and `rotateVector` accuracy across axes and scales `1e-3..1e3`.
- Approximation: Reviewed and inapplicable; exact inverse rotation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches; firsthand audit of `src/internal/rigid-transforms/rigidTransform/prepareLocalDirection.ts` and getter counting in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts` (earlier result, 42/42 matched) confirm 1 `frame.rotation` inversion read during preparation and 0 rotation reads across 16 subsequent direction probes without rebuilding.

- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.prepareParent

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns solving for a carrier's world frame given a child's local attachment and target world frame (`world * local^-1`) in `src/internal/rigid-transforms/rigidTransform/prepareParent.ts`, used by hand-prop placement, holsters, and IK carriers across packages. `AutoMovieGeometryRigidTransform.test.ts` checks recovery of `parent` from `child` and `world` across axes and scales `1e-3..1e3`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; precomputes `inverse = Quaternion.inverse(local.rotation)` once during preparation and reuses it across target world probes, though `rotateVector` and `subtract` allocate one temporary vector per probe.
- Shape construction: Reviewed and inapplicable; rigid-frame algebraic inversion.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form (`R_parent = norm(R_world * R_local^-1)`, `p_parent = p_world - R_parent * p_local`).
- Numerical decisions: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts` (earlier result, 42/42 matched); renormalizes `rotation` and inherits `rotateVector` overflow recovery across axes and scales `1e-3..1e3`.
- Approximation: Reviewed and inapplicable; exact rigid-frame parent formula.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches; firsthand audit of `src/internal/rigid-transforms/rigidTransform/prepareParent.ts` and getter counting in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts` (earlier result, 42/42 matched) confirm 1 `local.rotation` inversion read during preparation and 0 rotation reads across 16 subsequent world-frame probes without rebuilding.

- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.blend

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns weighted dual-quaternion linear blending (`DLB`, Kavan et al. 2008) of rigid frames in `src/internal/rigid-transforms/rigidTransform/blend.ts`, serving skinning, prop handoffs, and pose blending without shear or shrinkage. `AutoMovieGeometryRigidTransform.test.ts` verifies single-frame identity, zero-weight exclusion, screw midpoints, antipodal hemisphere invariance, pivot preservation across shares `0.1/0.5/0.8`, and multi-scale identical-frame stability. Earlier checks passed in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; computes real and dual accumulators in one linear pass over `frames` using scalar locals without allocating intermediate dual-quaternion records.
- Shape construction: Reviewed and inapplicable; frame blending only.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form by aligning every quaternion to the heaviest frame's hemisphere, accumulating real and dual parts, and normalizing by `length = hypotBinary64(rx, ry, rz, rw)`.
- Numerical decisions: Reviewed and previously verified in `src/internal/rigid-transforms/rigidTransform/blend.ts` and `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts` (earlier result, 42/42 matched); normalizes every frame weight by `maximum = weights[heaviest]!` so extreme common weights (`Number.MIN_VALUE`, `1e-200`, `1e200`, `Number.MAX_VALUE`) match `[1, 1]` bit-for-bit without overflowing or underflowing `length * length`.
- Approximation: Reviewed; DLB (Kavan et al. 2008) approximates ScLERP with exact rigid screw midpoints and pivot preservation verified across shares `0.1`, `0.5`, `0.8`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no hidden caches; scans `frames` twice (once for heaviest weight, once for accumulation) with zero heap allocations inside the loop and returns one fresh frame. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.bone

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns adapting a resolved skeleton bone's `worldPosition` and `worldRotation` into an `IAutoMovieRigidTransform` view in `src/internal/rigid-transforms/rigidTransform/bone.ts` for rigid attachment callers. `AutoMovieGeometryRigidTransform.test.ts` checks exact reference aliasing of `position` and `rotation`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; wraps the two existing references directly without copying vectors or quaternions.
- Shape construction: Reviewed and inapplicable; record view wrapper.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied with zero arithmetic.
- Numerical decisions: Reviewed; no floating-point operations.
- Approximation: Reviewed and inapplicable; exact reference projection.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with no hidden caches; intentionally reuses the bone's own `worldPosition` and `worldRotation` records without allocating copies per contract. Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.composeRootPivot

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns composing an external world rigid transform on the left of a root pose pivoting about a bind-pose root joint `bindPivot` in `src/internal/rigid-transforms/composeRootPivot.ts`, serving articulated Human rigs and Recovery fitters across arbitrary axes and scales. `AutoMovieGeometryRigidTransform.test.ts` verifies equivalence to explicit pivot-shift, child rotation, and external placement across three axes and scales `1e-3..1e3`. Earlier checks passed in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; computes only the composed root `position` and renormalized `rotation` directly from the three inputs without building 4x4 pivot matrices, though it allocates intermediate `shifted`, `rotated`, and unnormalized `multiply` records.
- Shape construction: Reviewed and inapplicable; rigid-frame pivot composition.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form (`R_0' = norm(R_ext * R_0)`, `t_0' = R_ext * (t_0 + j_0) - j_0 + t_ext`).
- Numerical decisions: Reviewed and previously verified in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts` (earlier result, 42/42 matched); renormalizes composed rotation and matches explicit pivot-shift, child rotation, and external placement across three axes, scales `1e-3..1e3`, and edit-and-undo parity.
- Approximation: Reviewed and inapplicable; exact algebraic composition about `bindPivot`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls with zero global, `WeakMap`, input-attached, or argument-passed caches; direct closed-form evaluation builds no spatial, loft, winding, or skin index, leaves inputs unmodified, and satisfies edit-and-undo parity in `src/math/algebra/AutoMovieGeometryRigidTransform.test.ts` (earlier result, 42/42 matched).

- satisfied: true
