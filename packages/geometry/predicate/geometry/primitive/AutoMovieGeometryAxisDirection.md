# src/geometry/primitive/AutoMovieGeometryAxisDirection.ts#AutoMovieGeometryAxisDirection.project

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The operation removes from a direction its part along a unit tangent. It returns the rest with its length and the length of the direction, so a caller can refuse a direction that is almost parallel to the tangent.

[AutoMovieGeometryAxisDirection.project](../../../src/geometry/primitive/AutoMovieGeometryAxisDirection.ts) calls [projectAxisDirection](../../../src/internal/axis-direction/projectAxisDirection.ts). [admitStartDirection](../../../src/internal/surface-frame/engineViewAxis/admitStartDirection.ts) admits the first chart axis with it, and [projectUnitDirection](../../../src/internal/surface-frame/engineViewAxis/projectUnitDirection.ts) removes the drift of a carried one.

The focused local check passed.

`src/geometry/primitive/AutoMovieGeometryAxisDirection.test.ts#projects, normalizes and reflects directions across subnormal, ordinary and extreme scales`

`src/internal/axis-direction/projectAxisDirection.test.ts#scales a direction whose difference would overflow`

`src/internal/axis-direction/projectAxisDirection.test.ts#keeps a zero direction and a direction along the tangent unscaled`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. An ordinary call takes one length for the rest and one for the direction. The second is saved if the caller states it. No shape and no mass is computed.
- Shape construction: Reviewed and rejected. One vector is returned. A whole frame would add an axis nobody asked for.
- Spatial queries: Reviewed and rejected. The input is a pair of vectors.
- Coupling: Reviewed and rejected. The rest follows from one product and one subtraction, so nothing is solved.
- Numerical decisions: Reviewed and applied. A component beyond a quarter of the greatest double or a rest below the normal range is divided by its largest component first. The returned lengths then belong to the divided direction. No sign is decided.
- Approximation: Reviewed and rejected. The formula is exact up to its rounding. A direction close to the tangent loses digits to cancellation, which the caller sees in the ratio of both lengths.

`src/geometry/primitive/AutoMovieGeometryAxisDirection.test.ts#reuses caller-supplied targetNorm, squaredNorm and norm without redundant hypot calls and preserves edit/undo parity` counts the square roots with and without a stated length on ordinary, huge and subnormal input. The tangents of the public cases are coordinate axes only. A control with an oblique tangent is missing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Nothing is kept between calls. A stated length must belong to the present direction. A changed tangent leaves that length valid and changes the rest. The public case restores a changed direction and compares the results. No case changes the tangent alone.

- satisfied: true

# src/geometry/primitive/AutoMovieGeometryAxisDirection.ts#AutoMovieGeometryAxisDirection.reflect

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The operation mirrors a vector in the plane through the origin that stands across a direction. The direction needs no unit length. A zero direction leaves the vector unchanged.

[AutoMovieGeometryAxisDirection.reflect](../../../src/geometry/primitive/AutoMovieGeometryAxisDirection.ts) calls [reflectAxisDirection](../../../src/internal/axis-direction/reflectAxisDirection.ts). [transportChartAxis](../../../src/internal/surface-frame/engineViewAxis/transportChartAxis.ts) carries a chart axis along a curve with three reflections.

The focused local check passed.

`src/geometry/primitive/AutoMovieGeometryAxisDirection.test.ts#projects, normalizes and reflects directions across subnormal, ordinary and extreme scales`

`src/internal/axis-direction/reflectAxisDirection.test.ts#reflects through the unit normal when the squared norm overflows or is subnormal`

`src/internal/axis-direction/reflectAxisDirection.test.ts#keeps the vector for a zero direction`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. An ordinary call takes no square root. A stated squared length saves one product of the direction with itself. No shape and no mass is computed.
- Shape construction: Reviewed and applied. The vector is changed directly. A 3 by 3 matrix would be built and multiplied for the same result.
- Spatial queries: Reviewed and rejected. The input is a pair of vectors.
- Coupling: Reviewed and rejected. The result follows from one product, so nothing is solved.
- Numerical decisions: Reviewed and applied. A squared length below the normal range or a component whose square could overflow takes the unit direction instead. No sign is decided.
- Approximation: Reviewed and rejected. The formula is exact up to its rounding. The public case restores a vector by a second reflection within 1e-12.

The reuse case counts the component reads of the direction for 8 and 16 calls. A stated squared length saves six reads per call. An independent comparison with a reflection matrix is missing.

`src/geometry/primitive/AutoMovieGeometryAxisDirection.test.ts#reuses caller-supplied targetNorm, squaredNorm and norm without redundant hypot calls and preserves edit/undo parity`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Nothing is kept between calls. `transportChartAxis` measures the chord once and uses its squared length for two reflections. A changed direction needs a new squared length. The public case repeats a call with a stated squared length. It does not change the direction in between.

- satisfied: true

# src/geometry/primitive/AutoMovieGeometryAxisDirection.ts#AutoMovieGeometryAxisDirection.unit

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The operation divides a vector by its length. A vector without length returns unchanged, and its caller must refuse it.

[AutoMovieGeometryAxisDirection.unit](../../../src/geometry/primitive/AutoMovieGeometryAxisDirection.ts) calls [unitAxisDirection](../../../src/internal/axis-direction/unitAxisDirection.ts). [minimal](../../../src/internal/surface-frame/engineViewAxis/minimal.ts) and [engineViewJointedPath/prepare](../../../src/internal/surface-frame/engineViewJointedPath/prepare.ts) use it for tangents and turn axes.

The focused local check passed.

`src/geometry/primitive/AutoMovieGeometryAxisDirection.test.ts#projects, normalizes and reflects directions across subnormal, ordinary and extreme scales`

`src/internal/axis-direction/unitAxisDirection.test.ts#keeps the direction of a subnormal or overflowing vector`

`src/internal/axis-direction/unitAxisDirection.test.ts#returns a zero vector or a zero norm unchanged for the caller's admission`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. An ordinary call with a stated length takes no square root. No frame, shape or mass is computed.
- Shape construction: Reviewed and rejected. One vector is returned.
- Spatial queries: Reviewed and rejected. The input is one vector.
- Coupling: Reviewed and rejected. The three components are scaled by one number.
- Numerical decisions: Reviewed and applied. A length below the normal range or a component beyond half the greatest double is divided by the largest component and measured again. No sign is decided.
- Approximation: Reviewed and rejected. The result is exact up to its rounding. The public case checks a squared length within 1e-12 of one.

The reuse case counts zero square roots with a stated length and at least one without it. A comparison with an independently rounded unit vector is missing.

`src/geometry/primitive/AutoMovieGeometryAxisDirection.test.ts#reuses caller-supplied targetNorm, squaredNorm and norm without redundant hypot calls and preserves edit/undo parity`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Nothing is kept between calls. A stated length must belong to the present vector, and a length of another vector gives a wrong size without a finding. The public case repeats a call with a stated length. It does not change the vector in between.

- satisfied: true
