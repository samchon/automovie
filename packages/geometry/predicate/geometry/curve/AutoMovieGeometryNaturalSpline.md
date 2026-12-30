# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.create

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Nonuniform abscissae and scalar samples determine the natural interpolant with zero endpoint curvatures. Two knots reduce the problem to a line.

Source and cases include [AutoMovieGeometryNaturalSpline.create](../../../src/geometry/curve/AutoMovieGeometryNaturalSpline.ts), [createNaturalSpline](../../../src/internal/curve-interpolation/createNaturalSpline.ts) and [AutoMovieGeometryNaturalSpline.test.ts, line 8](../../../src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts#L8).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts#one knot snapshot serves shared jets through edits and restoration`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For n knots compute n−1 secants and perform a forward elimination and backward substitution on tridiagonal rows. A dense solve would store n² coefficients and perform cubic work. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Return the prepared scalar spline coefficients. No mesh is needed for interpolation.
- Spatial queries: The tridiagonal order follows increasing knots without a search index.
- Coupling: The interior curvatures satisfy the global continuity equations with zero curvature at both ends.
- Numerical decisions: Compare curvatures with independent dense elimination and check position, slope and curvature from both sides of each knot. Closely spaced knots require a separate conditioning check.
- Approximation: The data specify the interpolant. Check interpolation and C2 continuity against the independent solve.

The work comparison for `create` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The solve owns copies of both arrays and can retain the left tangents. Count one solve for repeated reads, then change a middle sample and restore it. Compare each new preparation with the untouched snapshot. Current evidence does not establish the full reuse and invalidation comparison for `create`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.derivative

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The first and second derivatives come from the selected spline span. Outside the data range the end tangent continues and curvature vanishes.

Source and cases include [AutoMovieGeometryNaturalSpline.derivative](../../../src/geometry/curve/AutoMovieGeometryNaturalSpline.ts), [deriveNaturalSpline](../../../src/internal/curve-interpolation/deriveNaturalSpline.ts) and [AutoMovieGeometryNaturalSpline.test.ts, line 71](../../../src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts#L71).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts#create, evaluate, derivative, read, and jerk match C2 natural cubic laws across scales and linear extrapolation`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Use one lookup for both orders. A pair of separate derivative calls would locate twice. Neither the value polynomial nor the third derivative is required. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Only the first two rates are evaluated.
- Spatial queries: A binary search selects the interval and the end conditions select extrapolation.
- Coupling: The local slope and curvature use the same endpoint curvatures and width.
- Numerical decisions: Compare with differentiated polynomial coefficients at an interior point, both ends and the two exterior rays. A two-knot line has constant slope and zero curvature.
- Approximation: Check the polynomial derivatives directly, including zero curvature on the extensions.

The work comparison for `derivative` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuse the stored left tangent or derive it from the neighbouring values and curvatures. Compare both paths when a sample changes and when the original sample is restored. Current evidence does not establish the full reuse and invalidation comparison for `derivative`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.evaluate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A prepared natural spline returns the scalar ordinate at an interior coordinate or on the linear extension at either end.

Source and cases include [AutoMovieGeometryNaturalSpline.evaluate](../../../src/geometry/curve/AutoMovieGeometryNaturalSpline.ts), [evaluateNaturalSpline](../../../src/internal/curve-interpolation/evaluateNaturalSpline.ts) and [AutoMovieGeometryNaturalSpline.test.ts, line 60](../../../src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts#L60).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts#the natural arch through three samples is (3x - x cubed) / 2 on its first interval`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Locate one span and evaluate one ordinate. Compare with a complete jet read that also evaluates two unused derivatives at a strictly interior point. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: An ordinate is sufficient without constructing a sampled path.
- Spatial queries: locateSpan bisects the knot array. Compare its chosen interval with a linear scan at exact joins.
- Coupling: Once the global coefficients are prepared only one span contributes to a value.
- Numerical decisions: Compare all interpolated knots with the supplied samples and the extension with independent endpoint lines. Include a translated nonuniform grid.
- Approximation: End rays continue linearly. Do not extend the nearest cubic polynomial outside its chart.

The work comparison for `evaluate` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The current span supplies the local width and slope. Probe in reverse order and across both endpoints, then compare an edited and restored solve with the original. Current evidence does not establish the full reuse and invalidation comparison for `evaluate`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.jerk

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The third derivative is constant within a cubic span and zero outside the linear extensions. A knot chooses the span on its right except at the last knot.

Source and cases include [AutoMovieGeometryNaturalSpline.jerk](../../../src/geometry/curve/AutoMovieGeometryNaturalSpline.ts), [readNaturalSplineJerk](../../../src/internal/curve-interpolation/readNaturalSplineJerk.ts) and [AutoMovieGeometryNaturalSpline.test.ts, line 140](../../../src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts#L140).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts#bounds binary-search knot reads and checks interior knot jerk continuity`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A selected interval needs two curvatures and one width. Compare with two complete derivative readings and differencing, which also introduces a step-dependent error. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: No sampled derivative curve is needed for the scalar jerk.
- Spatial queries: Check the domain before a span lookup. Compare the knot-side choice with a direct scan.
- Coupling: The difference of the two incident curvatures divided by width determines the third derivative.
- Numerical decisions: Use the exact derivative of each independently solved polynomial. Probe immediately to either side of an interior knot and at both exterior boundaries.
- Approximation: The third derivative can jump at a knot even though the interpolant is C2. Check one-sided values.

The work comparison for `jerk` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

No differencing history is needed. Editing a knot spacing changes the width and the global solve. Compare the entire restored sequence of one-sided jerks. Current evidence does not establish the full reuse and invalidation comparison for `jerk`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.periodic

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The periodic convenience function returns the angle reader from AutoMovieGeometryPeriodicCubic.create. It interpolates the cyclic samples across the seam.

Source and cases include [AutoMovieGeometryNaturalSpline.periodic](../../../src/geometry/curve/AutoMovieGeometryNaturalSpline.ts), [AutoMovieGeometryPeriodicCubic](../../../src/geometry/curve/AutoMovieGeometryPeriodicCubic.ts), [createPeriodicCubic](../../../src/internal/periodic-cubic/createPeriodicCubic.ts) and [AutoMovieGeometryNaturalSpline.test.ts, line 126](../../../src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts#L126).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts#periodic reproduces periodic cosine samples and wraps identically across +/-2pi`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Prepare one cyclic system for q probes and never request an enclosure. Recreating the reader on every angle would solve q systems of the same size. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Return a phase reader without building a closing polygon.
- Spatial queries: The regular grid selects a span by wrapped division, with no knot scan.
- Coupling: The wrapped endpoints require a cyclic solve. A natural end condition would change the seam.
- Numerical decisions: Compare a constant and a sampled periodic signal at wrapped angles with an independent cyclic solve. Check negative angles and the full-turn boundary.
- Approximation: Verify the cyclic interpolation law directly and distinguish it from reconstructing unsampled harmonics.

The work comparison for `periodic` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned closure retains the solved coefficients. Modify a sample after construction, compare old and newly prepared readers and repeat after restoring it. Current evidence does not establish the full reuse and invalidation comparison for `periodic`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A combined probe returns value, slope and curvature. The optional interval hint is valid only while the query lies in its half-open span.

Source and cases include [AutoMovieGeometryNaturalSpline.read](../../../src/geometry/curve/AutoMovieGeometryNaturalSpline.ts), [readNaturalSpline](../../../src/internal/curve-interpolation/readNaturalSpline.ts) and [AutoMovieGeometryNaturalSpline.test.ts, line 37](../../../src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts#L37).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts#reuses each solved span tangent without rereading its far ordinate`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The three quantities share one interval selection and one tangent. A hit on a valid hint avoids the search. Otherwise use one lookup against two for separate value and derivative readers. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: All three scalar outputs come from one prepared span without meshing.
- Spatial queries: Validate the hinted half-open interval before falling back to binary search.
- Coupling: Value and rates share the same offsets and curvature difference. Separate extension helpers cover exterior probes.
- Numerical decisions: Compare with an independently differentiated spline both at exact knots and on the exterior rays. A stale hint at its right endpoint must not choose the wrong polynomial.
- Approximation: Compare the three outputs against the generating polynomial and its derivatives at one common abscissa.

The work comparison for `read` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The hint contains an index only. Check forward, backward and discontinuous query order with an invalid index, then compare restored data with reads made without a hint. Current evidence does not establish the full reuse and invalidation comparison for `read`.

- satisfied: false

