# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.create

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`create` forwards knots and values to `src/internal/curve-interpolation/createNaturalSpline.ts#createNaturalSpline`, solving knot curvatures and retaining left span tangents in an owned spline snapshot. It owns shared natural cubic spline construction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests a spline snapshot with curvatures and tangents; the tridiagonal solve runs once over `n` knots.
- Shape construction: The helper constructs zero-endpoint curvature spans and left tangents from the knot/value law; fewer than two knots yield zero curvatures and duplicate adjacent knots produce nonfinite values as documented, without hiding the input defect.
- Spatial queries: Inapplicable; scalar spline preparation only.
- Coupling: Knot spacings, values and endpoint curvature conditions are coupled in the tridiagonal system; its solution supplies span curvatures and left tangents used by all readers.
- Numerical decisions: Binary64 tridiagonal elimination in `createNaturalSpline.ts`; no pivoting beyond the natural positive-definite system is required for strictly increasing knots.
- Approximation: No approximation; the cubic interpolant is determined exactly by the stated linear system before rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned spline owns its knot snapshot and arrays so repeated evaluations reuse curvatures/tangents without recomputation; no global or hidden cache exists and invalidation is by replacing the snapshot.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.evaluate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`evaluate` forwards a spline and abscissa to `src/internal/curve-interpolation/evaluateNaturalSpline.ts#evaluateNaturalSpline`, evaluating the piecewise cubic with the documented straight end tangent beyond end knots. It owns shared natural-spline value reads in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only one value at `x` is requested; one interval lookup and cubic evaluation.
- Shape construction: Inapplicable; evaluation reuses the prepared spline coefficients.
- Spatial queries: Inapplicable; direct interval lookup over the stored knot array.
- Coupling: Interval selection and end-extension rule are coupled to the spline snapshot's knot array.
- Numerical decisions: Binary64 Horner-style cubic evaluation in `evaluateNaturalSpline.ts`.
- Approximation: The piecewise cubic is evaluated exactly as constructed; beyond endpoints the documented linear tangent extension is an explicit rule, not hidden approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Reuses the spline's prepared knots, curvatures and tangents without rebuilding; stateless per query and no hidden cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.derivative

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`derivative` forwards a spline and `x` to `src/internal/curve-interpolation/deriveNaturalSpline.ts#deriveNaturalSpline`, returning `[S'(x), S''(x)]` with zero curvature beyond ends. It owns shared derivative reads in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Two derivative values are requested; one interval lookup and two local formulas.
- Shape construction: Inapplicable; reuses prepared spline spans.
- Spatial queries: Inapplicable; direct interval lookup.
- Coupling: First and second derivatives are computed from the same interval selection and knot curvatures/slopes, coupling their endpoint behavior.
- Numerical decisions: Binary64 formulas `S' = slope + M_k t + (M_{k+1}-M_k)t^2/(2h)` and `S'' = M_k + (M_{k+1}-M_k)t/h` in `deriveNaturalSpline.ts`.
- Approximation: Exact evaluation of the constructed cubic; end behavior uses explicit straight-tangent extension.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Reuses the prepared spline without rebuilding; no retained state between calls.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`read` forwards a spline and `x` to `src/internal/curve-interpolation/readNaturalSpline.ts#readNaturalSpline`, returning value and first/second derivatives with one shared interval lookup. It owns shared combined spline reads in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Three values (value and two derivatives) are requested; the shared lookup avoids repeating interval selection.
- Shape construction: Inapplicable; uses prepared spline spans.
- Spatial queries: Inapplicable; direct interval lookup.
- Coupling: Value and derivatives share one interval selection and the same span data, ensuring consistency across the three outputs.
- Numerical decisions: Binary64 evaluation in `readNaturalSpline.ts`/`readNaturalSplineValue.ts`/`readNaturalSplineDerivative.ts`.
- Approximation: Exact evaluation of the constructed cubic with explicit end extension.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Reuses prepared spline data and performs one lookup per request; no cache or hidden state.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.jerk

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`jerk` forwards a spline and `x` to `src/internal/curve-interpolation/readNaturalSplineJerk.ts#readNaturalSplineJerk`, returning the constant third derivative `(M_{k+1}-M_k)/h` per interval or zero beyond ends. It owns shared jerk reads in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only `S^(3)(x)` is requested; one interval lookup and one subtraction/division.
- Shape construction: Inapplicable; reuses prepared curvatures.
- Spatial queries: Inapplicable; direct interval lookup.
- Coupling: Interval selection couples to the spline knot array and adjacent curvatures.
- Numerical decisions: Binary64 subtraction/division in `readNaturalSplineJerk.ts`.
- Approximation: Exact per-interval jerk of the constructed cubic; zero beyond endpoints as documented.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Reuses prepared spline arrays without rebuild; no cache.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.periodic

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`periodic` forwards values to `AutoMovieGeometryPeriodicCubic.create` and returns its `at` reader, exposing the periodic cubic spline through equally spaced phases. It owns shared periodic spline access in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests a phase reader for periodic values; `createPeriodicCubic` solves curvatures once and `at` evaluates one cell.
- Shape construction: Inapplicable to scalar spline evaluation; the cyclic system is solved by the two-pass Unser recursion as in `src/internal/periodic-cubic/createPeriodicCubic.ts`.
- Spatial queries: Inapplicable; O(1) cell lookup per phase read.
- Coupling: Period wrap, cell index and cubic coefficients are coupled in the prepared reader; overflow of the solve/reading throws during preparation.
- Numerical decisions: Binary64 two-pass inverse filter and cubic evaluation with `positiveModulo` wrapping.
- Approximation: The returned reader is the computed binary64 spline; the range conversion (not used here) is outward-enclosing as documented.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Preparation runs once per call and the returned reader owns its copied controls/curvatures across later phase probes; no global or hidden cache exists.
- satisfied: true
