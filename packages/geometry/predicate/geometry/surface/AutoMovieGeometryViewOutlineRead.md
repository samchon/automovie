# src/geometry/surface/AutoMovieGeometryViewOutlineRead.ts#AutoMovieGeometryViewOutlineRead.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[at.ts](../../../src/internal/curve/engineViewOutlineRead/at.ts) reads an outline's value with its first two derivatives, both in the outline's own parameter and in the station. It says where the station lies and why station derivatives are absent: a pole, a singular parameter or an overflow. A station outside the parameter's domain is refused with the violated pole or interval.

The inputs are an admitted outline and a station, and the result needs the curve's own polynomial and the chain rule of its parameter, which Geometry owns. At a pole the station has no derivatives while the parameter still has them, so the result keeps both apart. Natural and constrained outlines, and all three kinds of parameter, are read by the same steps.

`src/geometry/surface/AutoMovieGeometryViewOutlineRead.test.ts#natural and Hermite reads reuse the same %i prepared knots` reads both kinds of interpolation, and `src/geometry/surface/AutoMovieGeometryViewOutlineRead.test.ts#value skips derivative work, at locates one O(log N) span, poles stay qualified, and edit/undo matches parity` reads a pole.

`src/internal/curve/engineViewOutlineRead/at.test.ts#refuses a station outside the parameter domain` requires the text for a pole, and `src/internal/curve/engineViewOutlineRead/at.test.ts#snaps a station within tolerance of an angle end onto it and refuses one beyond` the text for an interval.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. One span gives the value and both derivatives. At a pole only the derivatives are read, because the value is zero.
- Shape construction: Reviewed, nothing to apply. The result is one reading of a graph.
- Spatial queries: Reviewed and applied. The span is found by one binary search, in at most log2(n) + 1 comparisons for n knots. Separate reads of the three numbers would search three times.
- Coupling: Reviewed and applied. The station is converted once, and the derivatives of that conversion serve the availability check and the chain rule.
- Numerical decisions: Reviewed and applied. A pole is recognized by equality with the declared station. The second derivative uses the exact sum of [composeCurvature.ts](../../../src/internal/curve/engineViewParameter/composeCurvature.ts) where binary64 would lose it.
- Approximation: Reviewed, nothing to fit. The outline's own polynomial is evaluated.

`src/geometry/surface/AutoMovieGeometryViewOutlineRead.test.ts#value skips derivative work, at locates one O(log N) span, poles stay qualified, and edit/undo matches parity` bounds the reads of a natural spline. The derivatives of a constrained outline have no independent control.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A read uses the coefficients that `AutoMovieGeometryViewOutline.create` prepared and changes none of them. It keeps nothing for the next one. `src/geometry/surface/AutoMovieGeometryViewOutlineRead.test.ts#natural and Hermite reads reuse the same %i prepared knots` covers both kinds of outline. The focused local run passes.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewOutlineRead.ts#AutoMovieGeometryViewOutlineRead.value

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[value.ts](../../../src/internal/curve/engineViewOutlineRead/value.ts) reads only the value of an outline at a station. It refuses a station outside the parameter's domain with the same text as `at`.

The inputs are an admitted outline and a station, and the one number asked for needs no derivative. Evaluating a prepared curve is Geometry's work, and the values can be lengths, angles or shares. [prepareOriginAxis.ts](../../../src/internal/surface-frame/engineViewParallelAxis/prepareOriginAxis.ts) reads several outlines that share a station, so it takes the two steps of this operation, [mapStation.ts](../../../src/internal/curve/engineViewParameter/mapStation.ts) and [valueAt.ts](../../../src/internal/curve/engineViewOutlineRead/valueAt.ts), and converts the station once. Both follow one law.

`src/geometry/surface/AutoMovieGeometryViewOutlineRead.test.ts#verifies OutlineRead.{value,at} and ParallelAxis.{create,from} across scales and refusals` reads a line at three sizes, and `src/geometry/surface/AutoMovieGeometryViewOutlineRead.test.ts#value skips derivative work, at locates one O(log N) span, poles stay qualified, and edit/undo matches parity` an outline of many knots with a pole. `src/internal/curve/engineViewOutlineRead/value.test.ts#refuses a station outside the parameter domain` requires the text of a refusal.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. No derivative of the outline or of its parameter is computed, where `at` finds four.
- Shape construction: Reviewed, nothing to apply. The result is one number.
- Spatial queries: Reviewed and applied. The span is found by one binary search. A pole needs none.
- Coupling: Reviewed and applied. One conversion of the station both admits it and gives its parameter.
- Numerical decisions: Reviewed and applied. A pole reads as exactly zero, whatever rounding the polynomial would leave.
- Approximation: Reviewed, nothing to fit. `at` evaluates the same polynomial.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The read uses prepared coefficients and keeps nothing, so an edited and restored knot gives the value of a fresh outline. `src/geometry/surface/AutoMovieGeometryViewOutlineRead.test.ts#value skips derivative work, at locates one O(log N) span, poles stay qualified, and edit/undo matches parity` compares an edited and restored knot. The focused local run passes.

- satisfied: true
