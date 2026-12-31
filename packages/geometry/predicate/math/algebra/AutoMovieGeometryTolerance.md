# src/math/algebra/AutoMovieGeometryTolerance.ts#AutoMovieGeometryTolerance.rotationErrorDegrees

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns one measure of the turn between two orientations, so every approximation check treats `q` and `-q` alike. Render reads it in `packages/render/src/internal/image-proxy/planImageProxy.ts` and `prepareImageProxy.ts` to space and judge the views of a proxy.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The function computes only the scalar angle, as `measureRotationError(actual, expected) * RAD2DEG`, and allocates nothing.
- Shape construction: Inapplicable to an angular metric.
- Spatial queries: Inapplicable to a constant-time quaternion error.
- Coupling: The closed form is the relative quaternion `actual * conj(expected)` and `2 * atan2(|vec|, |w|)`.
- Numerical decisions: [measureRotationError](../../../src/internal/visual-tolerance/measureRotationError.ts) divides each quaternion by its largest component, so no product overflows. Correctly rounded quotients of proportional quaternions are equal, and `(ax * ew - aw * ex) + (az * ey - ay * ez)` then cancels to exactly `0`. This covers equal, opposite and exactly scaled quaternions. A quaternion of zeros or with an infinite component gives NaN.
- Approximation: Inapplicable. Each component of the relative quaternion carries a few roundings of `2^-53`, so a small angle is wrong by about `1e-15` rad. An angle from `1 - cos` would lose half the digits there.

The cases for scaled, opposite and unusable quaternions have not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function is stateless and shares `measureRotationError.ts` with `withinRotation`. It builds no index, and the source holds no global, `WeakMap`, input-attached or argument-passed cache.

- satisfied: true

# src/math/algebra/AutoMovieGeometryTolerance.ts#AutoMovieGeometryTolerance.withinRotation

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the shared limit of 0.5 degrees and its comparison in `src/internal/visual-tolerance/fitsRotationTolerance.ts`. Render tests the turn between two views of a proxy with it in `packages/render/src/internal/image-proxy/planImageProxy.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A limit below zero or above 0.5 degrees returns false before any quaternion arithmetic. Otherwise the comparison is made in radians.
- Shape construction: Inapplicable to a tolerance test.
- Spatial queries: Inapplicable to a constant-time test.
- Coupling: The angle comes from `measureRotationError.ts`.
- Numerical decisions: The comparison includes the limit. A NaN limit or a quaternion without a direction makes it false.
- Approximation: The angle is compared with the policy limit itself. Its rounding, about `1e-15` rad, can decide only a turn that lies on the limit.

The case for turns at, below and above 0.5 degrees has not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function is stateless and reuses `measureRotationError.ts` without repeating the quaternion arithmetic. It builds no index, and the source holds no global, `WeakMap`, input-attached or argument-passed cache.

- satisfied: true

# src/math/algebra/AutoMovieGeometryTolerance.ts#AutoMovieGeometryTolerance.positionError

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the distance between a drawn point and its reference in one local space. The inputs are the two points, and the result is the length between them in metres, which `positionTolerance` limits. The measure belongs with the shared policy, so every check of an approximation means the same by a moved point. `packages/archetypes/src/internal/test/part-changes/comparePartProducts.ts` compares the points of two builds of a part with it. It reads coordinates only and does not know what was approximated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The function computes one Euclidean norm and allocates nothing.
- Shape construction: Inapplicable to a distance.
- Spatial queries: Inapplicable to a single difference of points.
- Coupling: The closed form is the shared [distance](../../../src/internal/vectors/vector3/distance.ts), `hypotBinary64` over the three coordinate differences.
- Numerical decisions: `hypotBinary64` scales the differences, so their squares neither overflow nor underflow.
- Approximation: Inapplicable. The error is the rounding of three differences and one norm. A caller keeps it small by giving points in a local space, as the name of the measure states.

The case for shifted points has not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function is stateless and shares the vector `distance` with `withinPosition`. It builds no index, and the source holds no global, `WeakMap`, input-attached or argument-passed cache.

- satisfied: true

# src/math/algebra/AutoMovieGeometryTolerance.ts#AutoMovieGeometryTolerance.positionTolerance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the absolute limit that 0.5% of a reference extent gives. Its part tolerance calls it in `src/internal/part-model/measurePartSceneTolerance.ts` to turn the smallest extent of a scene into a drawing distance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The function computes one product of the share and the reference extent and allocates nothing.
- Shape construction: Inapplicable to a scalar limit.
- Spatial queries: Inapplicable to a scalar limit.
- Coupling: The limit is a closed form.
- Numerical decisions: A negative or infinite extent, a share outside the policy, or a zero extent without a positive finite `characteristicExtent` gives NaN. A NaN operand carries through the product. An invalid extent never falls back to `characteristicExtent`.
- Approximation: Inapplicable to a single product, which is rounded once.

The case for zero and invalid extents has not run on this revision, in which both relative limits share `src/internal/visual-tolerance/relativeTolerance.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function is stateless and shares `relativeTolerance.ts` with `sizeTolerance`. It builds no index, and the source holds no global, `WeakMap`, input-attached or argument-passed cache.

- satisfied: true

# src/math/algebra/AutoMovieGeometryTolerance.ts#AutoMovieGeometryTolerance.withinPosition

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the comparison of a displacement with 0.5% of a local extent. The inputs are two points and the extent of the thing they belong to, and the result is whether the approximation is accepted. `packages/human/src/internal/test/skin-rig/humanApproximation.ts` judges moved skin points with it. The limit follows the stated extent, so it holds for a finger and for a building. A caller can only make the limit stricter.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The function computes one distance and one limit. It measures the distance even when the limit is invalid.
- Shape construction: Inapplicable to a tolerance test.
- Spatial queries: Inapplicable to a constant-time test.
- Coupling: The function compares the shared vector `distance` with `positionTolerance`.
- Numerical decisions: The comparison includes the limit. A NaN limit or a NaN distance makes it false.
- Approximation: Inapplicable. The distance is compared with the policy limit itself.

The case for shifted points and zero extents has not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function is stateless and repeats neither the distance nor the limit. It builds no index, and the source holds no global, `WeakMap`, input-attached or argument-passed cache.

- satisfied: true

# src/math/algebra/AutoMovieGeometryTolerance.ts#AutoMovieGeometryTolerance.sizeTolerance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the absolute limit that 0.5% of a reference size gives. Human reads it in `packages/human/src/internal/profile-loft/limb/sketchHumanFoot.ts` as the allowance of a foot breadth.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The function computes one product of the share and the size and allocates nothing.
- Shape construction: Inapplicable to a scalar limit.
- Spatial queries: Inapplicable to a scalar limit.
- Coupling: The limit is a closed form.
- Numerical decisions: `Math.abs(referenceSize)` lets a signed size work the same way. An infinite size, a share outside the policy, or a zero size without a positive finite `characteristicExtent` gives NaN. A NaN operand carries through the product.
- Approximation: Inapplicable to a single product, which is rounded once.

The case for sizes around 0.5% and for a zero size has not run on this revision, in which both relative limits share `src/internal/visual-tolerance/relativeTolerance.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function is stateless and shares `relativeTolerance.ts` with `positionTolerance`. It builds no index, and the source holds no global, `WeakMap`, input-attached or argument-passed cache.

- satisfied: true

# src/math/algebra/AutoMovieGeometryTolerance.ts#AutoMovieGeometryTolerance.withinSize

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns the comparison of a size with 0.5% of its reference. Human decides with it in `packages/human/src/internal/profile-loft/limb/sketchHumanFoot.ts` whether a drawn foot has the asked breadth.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The function computes one absolute difference and one limit.
- Shape construction: Inapplicable to a tolerance test.
- Spatial queries: Inapplicable to a constant-time test.
- Coupling: The function compares `Math.abs(actualSize - expectedSize)` with `sizeTolerance`.
- Numerical decisions: The comparison includes the limit. A NaN limit or a NaN size makes it false.
- Approximation: Inapplicable. The difference is compared with the policy limit itself.

The case for sizes around 0.5% has not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function is stateless and takes its limit from `sizeTolerance`. It builds no index, and the source holds no global, `WeakMap`, input-attached or argument-passed cache.

- satisfied: true
