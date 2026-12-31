# src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts#AutoMovieGeometryBernsteinSubdivision64.restrict

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A vector polynomial and an ordered interval of its chart give the same curve on that interval. [restrictBernsteinVector](../../../src/internal/bernstein-polynomials/restrictBernsteinVector.ts) accepts any degree and refuses an empty, reversed or outside interval. Its callers have unrelated inputs. [Local Hermite fields](../../../src/internal/local-hermite-field/prepareLocalHermiteField.ts) cut paths at common phases. The [atlas plan](../../../src/internal/curve/engineCurve/bicubicAtlasPlan64.ts) cuts boundary nets. Recovery cuts [chart leaves](../../../../recovery/src/internal/chart-fitting/fitRecoveryChartLeaf.ts) and [event curves](../../../../recovery/src/internal/event-curves/readRecoveryEventCurveControls.ts). None of them passes anything but controls and phases.

[Line 32](../../../src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts#L32) compares an inner and a very short interval with the parent and tries four invalid intervals. The case passed locally.

`src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts#splits, restricts and trisects vector and scalar Bernstein polynomials across scales`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The whole chart takes one copy of the N controls and no blend. One cut takes N(N − 1)/2 blends and two cuts take N(N − 1). Two calls of the splitter do the same blends for two cuts but copy 4N triples, N of them for a left part that is dropped. The lower cut therefore reduces the owned row in place, and an inner interval copies 2N. No mesh or mass is requested or built.
- Shape construction: Applied. The result has the degree of its parent and is the same polynomial in real arithmetic, so nothing is sampled or fitted.
- Spatial queries: Not applicable. The interval is given in the chart.
- Coupling: Applied. After the upper cut at b, the lower cut lies at a/b of the remaining chart. Nothing is solved.
- Numerical decisions: Reviewed. The interval is admitted by three exact comparisons without a tolerance.
- Approximation: None is made in real arithmetic. For degree d, coordinates up to M and u = 2^-53, each cut adds at most 5dMu and the rounded a/b at most 2dMu, which gives 12dMu to first order. The control with two splits runs the same blends in the same order and returns the same bits.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The result owns every triple and nothing outlives the call, so an edited control or its undo is read afresh. The field cuts a path at the phases of an interval and keeps the piece for the neighbouring intervals. A caller that needs every consecutive piece of a cubic uses `AutoMovieGeometryCurveMath64.partition`, which takes one cut per seam instead of two per piece. The atlas shares the nets that its boundary preparation has already cut. Recovery's chart readers evaluate a single point directly and cut only where they need the controls of a piece.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts#AutoMovieGeometryBernsteinSubdivision64.restrictS

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Scalar coefficients and an ordered interval give the coefficients on that interval. [restrictBernsteinScalar](../../../src/internal/bernstein-polynomials/restrictBernsteinScalar.ts) refuses the same intervals as the vector form. [Support lofts](../../../src/internal/loft/planSupportLoft64.ts) cut a slack polynomial between two close events to see whether they can share a station. In Recovery it serves separate calculations. [Curve spans](../../../../recovery/src/internal/compact-approximation/createRecoveryCurveSpans.ts) and [tangent pieces](../../../../recovery/src/internal/compact-approximation/fitRecoveryTangentPiece.ts) cut coordinate polynomials for a fit. The [conic](../../../../recovery/src/internal/compact-approximation/decideRecoveryConicError.ts) and [polynomial](../../../../recovery/src/internal/compact-approximation/decideRecoveryPolynomialError.ts) error decisions cut error polynomials for a sign. The function knows none of these meanings.

[Line 32](../../../src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts#L32) checks an inner interval at three scales, the last thousandth of a chart, invalid intervals and an edit with its undo. The case passed locally.

`src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts#splits, restricts and trisects vector and scalar Bernstein polynomials across scales`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. One cut of N coefficients takes N(N − 1)/2 scalar blends and two take twice that. Packing each coefficient into a triple for the vector form takes three times as many. The lower cut reduces the owned row in place, where a second split would allocate two more rows and drop one. The whole chart reads N coefficients and blends none. No mesh or mass is requested or built.
- Shape construction: Applied. The row keeps its degree and is the same polynomial in real arithmetic.
- Spatial queries: Not applicable. The interval is given in the chart.
- Coupling: Applied. The upper cut fixes the chart of the lower one, and a cut at an end of the chart is skipped.
- Numerical decisions: Reviewed. The interval is admitted by exact comparisons. The function decides no sign of the polynomial. A caller that does must include the bound below.
- Approximation: None is made in real arithmetic. For degree d, coefficients up to M and u = 2^-53 the error is at most 12dMu to first order. The control with two splits returns the same bits, and packing changes no coefficient.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function returns a new row and keeps nothing. An edited coefficient acts on the next call, and an undo restores the row. Callers keep a cut piece for all readings of its interval. A piece is one result per interval, so there is nothing to prepare across calls.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts#AutoMovieGeometryBernsteinSubdivision64.split

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

One parameter divides a vector polynomial of any degree into two that meet there. [splitBernsteinVector](../../../src/internal/bernstein-polynomials/splitBernsteinVector.ts) reads the controls and the parameter only. Geometry halves contour leaves with it while it [refines interactions](../../../src/internal/curve/engineCurve/refineContourInteractions64.ts). Kinematics halves the path of a mass centre in [checkMassReach](../../../../kinematics/src/internal/mass-movement/checkMassReach.ts). A section outline and a motion path have nothing else in common.

[Line 12](../../../src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts#L12) counts the reads of eight and sixteen controls and moves one seam copy without the other. The case passed locally.

`src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts#one input scan splits high degrees into independent endpoint and seam controls`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. One triangle of N(N − 1)/2 vector blends gives both parts, where cutting them separately takes N(N − 1). The working row ends as the right part, so N reads and 2N triples are enough. A cut at an end blends nothing. No mesh or mass is requested or built.
- Shape construction: Applied. Both parts keep the degree and are the parent polynomial in real arithmetic.
- Spatial queries: Not applicable. The caller supplies the parameter.
- Coupling: Applied. Every level reads the level before it, and its first and last entries are the controls of the two parts.
- Numerical decisions: Not applicable. No sign is decided, and the ends are compared exactly.
- Approximation: None is made in real arithmetic. For degree d, coordinates up to M and u = 2^-53 a control is within 5dMu to first order. Both parts receive the seam from the same entry, so it is equal in both. Cutting each part from its own triangle runs the same blends and returns the same bits.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Every intermediate is used by both parts and dropped with the call. The seam is copied, so writing one part never moves the other. A caller that halves again passes the part it already has. An edit or its undo changes only what the next call reads.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts#AutoMovieGeometryBernsteinSubdivision64.splitS

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

One parameter divides scalar coefficients of any degree into two rows. [splitBernsteinScalar](../../../src/internal/bernstein-polynomials/splitBernsteinScalar.ts) serves unrelated decisions. Kinematics halves the swing and border polynomials of joint limits. Recovery halves the error polynomials of [conic](../../../../recovery/src/internal/compact-approximation/decideRecoveryConicError.ts) and [polynomial](../../../../recovery/src/internal/compact-approximation/decideRecoveryPolynomialError.ts) fits and the law of its fisheye lens. The function reads the coefficients and the parameter only.

[Line 32](../../../src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts#L32) checks both ends, an inner cut against the parent and the seam of a polynomial of degree five. The case passed locally.

`src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts#splits, restricts and trisects vector and scalar Bernstein polynomials across scales`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. N coefficients take N(N − 1)/2 scalar blends for both rows. The vector form takes three times as many, and separate triangles twice as many. The two result rows are the only storage. No mesh or mass is requested or built.
- Shape construction: Applied. Both rows keep the degree and are the parent polynomial in real arithmetic.
- Spatial queries: Not applicable. The caller supplies the parameter.
- Coupling: Applied. One reduction yields both rows, and the retired last entry already stands where the right row needs it.
- Numerical decisions: Reviewed. The function decides no sign. Callers that read signs from the rows must include the bound below.
- Approximation: None is made in real arithmetic. For degree d, coefficients up to M and u = 2^-53 a coefficient is within 5dMu to first order. The seam is the same number in both rows. The vector control runs the same blends and returns the same bits.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Both rows belong to the caller, and nothing outlives the call. Subdividing callers pass on the row they already hold instead of cutting the parent again. An edited coefficient acts on the next call, and an undo restores both rows.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts#AutoMovieGeometryBernsteinSubdivision64.thirds

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A vector polynomial gives its three consecutive parts over equal thirds of the chart. This is binary64 subdivision of a curve, beside the cut at one phase and the restriction to one interval. [thirdBernsteinVector](../../../src/internal/bernstein-polynomials/thirdBernsteinVector.ts) reads the controls only and accepts any degree.

The two cuts divide the chart and not the length, so they do not depend on the curve. Whoever needs other parts asks for them by phase. No threshold or shape enters.

[Line 32](../../../src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts#L32) cuts a cubic path at three scales and an unrelated path of degree five. It compares an inner point of every part of the second with the parent. The [internal case](../../../src/internal/bernstein-polynomials/thirdBernsteinVector.test.ts) cuts a straight line into its unit thirds. Both cases passed locally.

`src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts#splits, restricts and trisects vector and scalar Bernstein polynomials across scales`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Splitting at one third and halving the rest takes two triangles, N(N − 1) blends for N controls. Three separate restrictions take four triangles. No mesh or mass is requested or built.
- Shape construction: Applied. The three parts keep the degree and are the parent polynomial up to the rounded third.
- Spatial queries: Not applicable. The cuts are fixed in the chart.
- Coupling: Applied. The second cut lies in the middle of what the first one leaves.
- Numerical decisions: Not applicable. No sign is decided.
- Approximation: The only one is the binary64 value of one third, which lies within u/3 of it, with u = 2^-53. A curve of degree d and coordinates up to M moves at most 2dM per unit, so the first cut moves by at most dMu. Two reductions add 10dMu to first order. Separate restrictions round their cuts as well and have a larger bound.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The remainder of the first cut is the input of the second, and nothing is cut twice. The three parts own their controls, so an edit of one moves no neighbour. The function keeps nothing, and an edit or undo of the parent is read afresh.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts#AutoMovieGeometryBernsteinSubdivision64.thirdsS

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A scalar polynomial gives one coefficient row for each equal third of its chart. The rows bound the values on their third, which makes this a step of certified binary64 math. [thirdBernsteinScalar](../../../src/internal/bernstein-polynomials/thirdBernsteinScalar.ts) reads the row only and accepts any degree.

The coefficients may stand for a length, an angle or a residual, because nothing in the function depends on their unit or sign. Reading signs from the rows, with the rounding that belongs to it, stays with the request that needs them.

[Line 32](../../../src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts#L32) cuts a cubic row at three scales and compares all three rows of an unrelated row of degree five with their parent. The [internal cases](../../../src/internal/bernstein-polynomials/thirdBernsteinScalar.test.ts) cut a constant and a square by hand. The cited cases passed locally.

`src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts#splits, restricts and trisects vector and scalar Bernstein polynomials across scales`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Two scalar triangles take N(N − 1) blends for N coefficients. The vector form takes three times as many, and three restrictions twice as many. No mesh or mass is requested or built.
- Shape construction: Applied. Each row keeps the degree of the parent.
- Spatial queries: Not applicable. The cuts are fixed in the chart.
- Coupling: Applied. Only the remaining two thirds are halved.
- Numerical decisions: Not applicable. No sign is decided.
- Approximation: The rounded third moves the first cut by at most u/3 and a value by at most dMu, for degree d, coefficients up to M and u = 2^-53. The two reductions add 10dMu to first order. The vector control cuts at the same number and returns the same bits.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The first cut supplies the row for the second. The rows are new and the call keeps nothing, so an edited coefficient or its undo changes only the next result.

- satisfied: true
