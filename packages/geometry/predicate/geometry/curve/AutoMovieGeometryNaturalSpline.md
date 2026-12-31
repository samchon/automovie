# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.create

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Increasing knots and one value at each give the smooth curve through them whose curvature vanishes at both ends. [createNaturalSpline](../../../src/internal/curve-interpolation/createNaturalSpline.ts) reads no unit or part. Geometry bends the [axis of a view](../../../src/internal/surface-frame/engineViewAxis/admitCurvedPath.ts), draws [loft outlines](../../../src/internal/construction-profile/prepareLoftOutline.ts) and prepares [view outlines](../../../src/internal/curve/engineViewOutline/create.ts) with it. Human measures the arc of a [garment wearer's shoulders](../../../../human/src/internal/garment-wearer/measureGarmentWearer.ts) and the sizes along a [limb](../../../../human/src/internal/profile-loft/limb/lineHumanStations.ts).

[Line 8](../../../src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts#L8) counts sample reads and compares edits with fresh solves. The [internal cases](../../../src/internal/curve-interpolation/createNaturalSpline.test.ts) check curvatures solved by hand. The cited cases passed locally.

`src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts#one knot snapshot serves shared jets through edits and restoration`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. n knots take n − 1 secants, one elimination and one substitution, about 20n operations. A dense elimination takes about n³/3 and stores n² entries. The left tangent of each interval is formed in the same pass, and an outline that does not publish it leaves it out. No mesh or mass is requested or built.
- Shape construction: Applied. One cubic per interval holds the curve, so no samples are kept.
- Spatial queries: Not applicable. The knots are already in order.
- Coupling: Applied. The curvatures depend on each other through neighbours only, so the system has three diagonals. The two ends are known to be zero and are not solved.
- Numerical decisions: Reviewed. The matrix is strictly diagonally dominant for increasing knots, so the elimination needs no pivot search.
- Approximation: None is made in real arithmetic. With each row divided by its diagonal the condition number is at most 3. With u = 2^-53 the curvatures are therefore within about 36u of the largest one, plus 30u times the largest (|l| + |r|)/(h + k). There l and r are the secants beside a knot, and h and k the widths. A dense elimination over the same rows is the independent control, and its bound grows with n.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One solve serves every later read. A read without it would repeat the solve, which costs more than the search and the cubic together. The result owns copies of the knots and values, so an edit of the source needs a new solve and never changes an old curve.

Callers solve each coordinate of a path once. The coordinates share their knots, and the elimination factors are formed again for each. They take a few operations per knot beside the separate secants and substitution, and the solve runs once per path.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.derivative

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A prepared spline gives its slope and curvature at any coordinate. Beyond the knots the end tangent continues without curvature. [deriveNaturalSpline](../../../src/internal/curve-interpolation/deriveNaturalSpline.ts) accepts any record of knots, values and curvatures. Geometry reads the ends of [view outlines](../../../src/internal/curve/engineViewOutlineRead/at.ts) with it, and Human limits the tangents of [limb profiles](../../../../human/src/internal/profile-loft/limb/lineHumanStations.ts) by its slope.

[Line 71](../../../src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts#L71) checks lines and curves at three scales, inside and beyond the knots. The case passed locally.

`src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts#create, evaluate, derivative, read, and jerk match C2 natural cubic laws across scales and linear extrapolation`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. One search serves both derivatives, and the value polynomial is not evaluated. Separate readings would search twice. No mesh or mass is requested or built.
- Shape construction: Applied. Both rates come from the interval's cubic without samples.
- Spatial queries: Applied. The interval is found by bisection in about log2(n) reads, where a scan takes up to n. An inner knot belongs to the interval on its right.
- Coupling: Applied. The slope and the curvature share the offset, the width and the two curvatures of one interval.
- Numerical decisions: Applied. The position relative to the end knots is decided by exact comparisons.
- Approximation: None is made in real arithmetic. For a slope up to S, curvatures up to M, a width h and u = 2^-53 the slope is within 10u(S + Mh) and the curvature within 10uM of the cubic with the same coefficients. A difference quotient of nearby values would add a truncation error and cancellation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A solved spline carries the left tangent of each interval, so a read repeats no secant. A plain record without tangents gives the same formula at the cost of one. The outline reader calls the function only where the combined reader does not apply, so no jet is read twice. The function keeps nothing, and a new record after an edit or undo answers for itself.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.evaluate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A prepared spline gives its value at any coordinate, along the end tangent beyond the knots. [evaluateNaturalSpline](../../../src/internal/curve-interpolation/evaluateNaturalSpline.ts) reads the record only. Geometry reads [view outlines](../../../src/internal/curve/engineViewOutlineRead/valueAt.ts) at their stations, and Human walks the arc of a [wearer's shoulders](../../../../human/src/internal/garment-wearer/measureGarmentWearer.ts).

[Line 60](../../../src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts#L60) compares an arch with its closed form. The [internal cases](../../../src/internal/curve-interpolation/evaluateNaturalSpline.test.ts) require every knot to return its own value. The cited cases passed locally.

`src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts#the natural arch through three samples is (3x - x cubed) / 2 on its first interval`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A read takes one search and one cubic. The combined reader would add two derivatives that the caller did not ask for. No mesh or mass is requested or built.
- Shape construction: Applied. The value comes from the interval's cubic without samples.
- Spatial queries: Applied. The interval is found by bisection in about log2(n) reads. An inner knot belongs to the interval on its right.
- Coupling: Applied. After the solve one interval contributes to a value.
- Numerical decisions: Applied. The last knot is recognised by exact comparison and returns its value, like every other knot.
- Approximation: None is made in real arithmetic. For a slope up to S, curvatures up to M, values up to Y, a width h and u = 2^-53 the value is within 10u(Sh + Mh²) + uY of the cubic with the same coefficients. The combined reader uses the same arithmetic and returns the same bits.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The left tangent comes from the solve and is not formed again. The function keeps nothing, so probes in any order give the same answers, and a record solved after an edit or undo answers for itself. The shoulder arc reads three coordinates at one place and searches its three knots for each. The three values are different, and the repeated search is two comparisons.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.jerk

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A prepared spline and a coordinate give the third derivative of the curve there. It is the one derivative that the combined reader does not return, because only it jumps at the knots. Reading it is binary64 math on a curve and not motion compilation, although its name comes from motion.

[readNaturalSplineJerk](../../../src/internal/curve-interpolation/readNaturalSplineJerk.ts) reads the knots and curvatures of the record. The coordinate and the values may have any unit. The result is constant in an interval, belongs to the interval on the right at a knot and is zero on the straight continuations. These rules come from the natural spline itself.

[Line 71](../../../src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts#L71) checks a straight and a curved spline at three scales against zero and against a difference of curvatures. [Line 140](../../../src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts#L140) bounds the knot reads on longer splines and checks which interval a knot reads. Both cases passed locally.

`src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts#create, evaluate, derivative, read, and jerk match C2 natural cubic laws across scales and linear extrapolation`

`src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts#bounds binary-search knot reads and checks interior knot jerk continuity`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A read takes one search, two curvatures and one quotient. Differencing two curvature readings searches twice. No mesh or mass is requested or built.
- Shape construction: Applied. The constant is read from the interval without samples.
- Spatial queries: Applied. A coordinate beyond the knots returns before any search. Others are found by bisection in about log2(n) reads.
- Coupling: Applied. Only the two curvatures of one interval contribute.
- Numerical decisions: Applied. The interval is decided by exact comparisons, and an inner knot belongs to the one on its right.
- Approximation: None is made in real arithmetic. The quotient has three rounded operations, so it is within a relative 3u of the one with the same curvatures in the normal range, with u = 2^-53. Differencing curvature readings adds cancellation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The solve already holds the curvatures, so a read prepares nothing. The function keeps nothing. A spline solved after an edited knot, and one after its undo, answer from their own arrays.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.periodic

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Values at equal steps around a turn give a function of the angle. The function returns the reader of [AutoMovieGeometryPeriodicCubic](../../../src/geometry/curve/AutoMovieGeometryPeriodicCubic.ts) and adds no rule. Human draws the outline of a [tooth crown](../../../../human/src/internal/head/mouth-construction/readHumanCrownSketch.ts) and of an [ear](../../../../human/src/internal/profile-loft/face/shapeHumanEar.ts) with that kernel. The values and the meaning of the turn stay with the request.

[Line 126](../../../src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts#L126) reads cosine samples at their angles and after whole turns. The case passed locally.

`src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts#periodic reproduces periodic cosine samples and wraps identically across +/-2pi`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Only the point reader is returned, and the enclosure of a range is not evaluated. One preparation of m values takes a number of operations proportional to m, where a dense solve takes about m³/3. No mesh or mass is requested or built.
- Shape construction: Applied. The reader holds one cubic per step and no polygon.
- Spatial queries: Applied. Equal steps give the interval by one division, so no knots are searched.
- Coupling: Applied. The curvatures are solved around the closed turn. Natural ends would break the joint.
- Numerical decisions: Applied. The angle is reduced to one turn before the interval is chosen, and no sign of the curve is decided. The kernel refuses values so large that its solve or a reading could leave binary64, by one comparison over the largest value.
- Approximation: None is made in real arithmetic beyond the reduction of the angle. The preparation and its bound are judged at the periodic cubic, whose function this is without a further operation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One preparation serves every angle that the returned function reads. It owns its values, so an edited sample needs a new function and leaves the old one unchanged. Nothing is kept outside it.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryNaturalSpline.ts#AutoMovieGeometryNaturalSpline.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A prepared spline gives its value, slope and curvature at one coordinate. [readNaturalSpline](../../../src/internal/curve-interpolation/readNaturalSpline.ts) serves two unrelated owners. [Loft outlines](../../../src/internal/construction-profile/prepareLoftOutline.ts) read both coordinates of a section, and [view outlines](../../../src/internal/curve/engineViewOutlineRead/readOutlinePolynomial.ts) read a profile over its height.

[Line 37](../../../src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts#L37) compares the combined and the separate readers after edits. The case passed locally.

`src/geometry/curve/AutoMovieGeometryNaturalSpline.test.ts#reuses each solved span tangent without rereading its far ordinate`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. All three results share one search, one offset and one curvature difference. Reading the value and the derivatives separately searches twice. No mesh or mass is requested or built.
- Shape construction: Applied. The jet comes from the interval's cubic without samples.
- Spatial queries: Applied. The interval is found by bisection in about log2(n) reads. An internal caller can pass the last interval, which two comparisons confirm before it is used.
- Coupling: Applied. One interval contributes. The straight continuations beyond the knots have their own formula.
- Numerical decisions: Applied. Exact comparisons decide the interval, and a hint that no longer holds the coordinate leads to the search.
- Approximation: None is made in real arithmetic. For a slope up to S, curvatures up to M, values up to Y, a width h and u = 2^-53 the errors are at most 10u(Sh + Mh²) + uY, 10u(S + Mh) and 10uM against the cubic with the same coefficients. The separate readers keep the same order of operations and return the same bits.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The solve supplies the left tangent, so a read forms no secant. The hint is an index owned by the caller and holds no result. It is checked on every read, so it cannot hide a changed spline. Loft outlines pass one hint for both coordinates, and the second one finds its interval without a search. After an edit and an undo a new solve gives the first jet again.

- satisfied: true
