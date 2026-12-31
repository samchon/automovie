# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.add

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Vector addition aligns degrees before combining controls. [addBernsteinVector](../../../src/internal/bernstein-polynomials/addBernsteinVector.ts) does this for the public [add](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts) and for two different calculations. [prepareBernsteinHermiteGrid](../../../src/internal/bernstein-polynomials/prepareBernsteinHermiteGrid.ts) adds a scaled rate path to an endpoint path to place a handle. [differentiateBernsteinGrid](../../../src/internal/bernstein-polynomials/differentiateBernsteinGrid.ts) subtracts one row of a surface from the next to get its rate. [Curve grids](../../../src/internal/curve/engineCurveGrid64/tessellate.ts) request both, and Recovery draws open runs with them. The [bicubic atlas](../../../src/internal/curve/engineCurve/prepareBicubicJet64.ts), which Recovery and Render realize, requests the rate of patches with stated controls. The operands are any two control paths, and the only decision is which of them has fewer controls.

[Line 198](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#L198) adds paths of equal and unequal degree. The case passed locally.

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#bounds reads, multi-step elevation, product convolution, and edit-undo parity`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. For N aligned triples the sum allocates N result triples and nothing else. Scaling the second path first and then adding allocates 2N for the same 3N products and 3N additions. No mesh or mass is requested or built.
- Shape construction: Applied. Only the shorter operand is elevated. Elevating both to their common degree would also copy the longer one.
- Spatial queries: Not applicable. Controls of equal degree pair by index.
- Coupling: Applied. After alignment each coordinate is its own scaled sum, so nothing is solved.
- Numerical decisions: Not applicable. The degree comparison is between integers, and no sign is decided.
- Approximation: None is made. Each coordinate is `p + factor * q` with two roundings, in the same order as the scale-then-add control. Both therefore return the same bits. Unequal degrees add the elevation error stated under `elevate`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Every returned triple is new, and the function keeps no state. Its result depends only on the two paths and the factor, so an edited input gives the fresh result and restoring the input restores it. The Hermite grid elevates its end paths once and passes the elevated rows to both additions, which therefore elevate nothing again unless a rate has a lower degree.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.addS

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The scalar sum uses the larger operand degree, with an optional scale on the second polynomial. Its callers ask for unrelated quantities. Recovery subtracts a fitted piece from a measured coordinate in [decideRecoveryPolynomialError](../../../../recovery/src/internal/compact-approximation/decideRecoveryPolynomialError.ts). Kinematics adds two squared swing shares in [swingFaults](../../../../kinematics/src/internal/least-work/swingFaults.ts) and a square to a line in [comfortControls](../../../../kinematics/src/internal/motion-measuring/comfortControls.ts). [addBernsteinScalar](../../../src/internal/bernstein-polynomials/addBernsteinScalar.ts) knows only two coefficient rows and the factor. The meaning of the polynomials stays with the callers.

[Line 198](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#L198) covers equal and unequal degrees. The case passed locally.

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#bounds reads, multi-step elevation, product convolution, and edit-undo parity`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Two rows of N coefficients take N products, N additions and one result row. Elevating both to their existing degree would copy 2N more entries. No mesh or mass is requested or built.
- Shape construction: Not applicable. The result is a coefficient row.
- Spatial queries: Not applicable. An index identifies both terms.
- Coupling: Applied. Only a shorter operand is aligned, and then every coefficient stands alone.
- Numerical decisions: Not applicable. No sign is decided here. Callers bound their own rounding.
- Approximation: None is made. Each coefficient is `x + factor * y` with two roundings, as in the control that elevates both rows, so equal degrees give the same bits. With `[1,2,3,4]`, its reverse and a factor of two both return `[9,8,7,6]`. Unequal degrees add the elevation error stated under `elevateScalar`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The sum returns a new row and keeps nothing. A row of the common degree is read in place and never written. Editing a coefficient changes the next result alone, and undoing the edit restores it. The named callers build each operand once per span and keep the sum for their own subdivision.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.choose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The coefficient for integer indices `0 <= k <= n` is a property of the basis, not of a caller. [binomialCoefficient](../../../src/internal/bernstein-polynomials/binomialCoefficient.ts) fills the rows for [polynomial products](../../../src/internal/bernstein-polynomials/binomialRow.ts). Recovery converts endpoint derivatives to controls with it in [createRecoveryCurveSpans](../../../../recovery/src/internal/compact-approximation/createRecoveryCurveSpans.ts) and forms the integrals of basis products in [fitRecoveryTangentPiece](../../../../recovery/src/internal/compact-approximation/fitRecoveryTangentPiece.ts).

[Line 9](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#L9) covers coefficients past the safe integers. The case passed locally.

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#rounds each Pascal coefficient once, even past the safe integer limit`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A request takes at most `min(k, n - k)` recurrence steps. The forward recurrence takes k, so `k = n - 1` costs it n − 1 steps against one. No mesh or mass is requested or built.
- Shape construction: Not applicable. The result counts subsets.
- Spatial queries: Not applicable.
- Coupling: Applied. Each step multiplies the previous coefficient, so no factorial is formed.
- Numerical decisions: Reviewed. The only comparison asks whether a product is a safe integer. A true product above the limit rounds to at least 2^53 and cannot pass it. Each accepted step divides `C(n, i-1) * (n - i + 1)` by `i`, whose quotient is the integer `C(n, i)`, so the division is exact.
- Approximation: Reviewed. Past the safe integers the recurrence continues in big integers and rounds once at the end. The result is therefore the binary64 number nearest to the true coefficient, or Infinity from 2^1024 on. Dividing the multiplier first would already round `C(11, 5) = 462`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function keeps no table, and its result depends on its two indices alone. A product asks for a whole row and fills its two halves in one pass, and that row ends with the product.

The callers of the public function hold the coefficients they read again. The Gram factor in [fitRecoveryTangentPiece](../../../../recovery/src/internal/compact-approximation/fitRecoveryTangentPiece.ts) takes the row of its degree d and the row of 2d. Both are read once for all spans of a fit and mirrored from their first halves, which takes floor(d / 2) + d + 2 requests. Asking inside the factorization would take 3(d + 1)(d + 2)/2 requests for every span. [createRecoveryCurveSpans](../../../../recovery/src/internal/compact-approximation/createRecoveryCurveSpans.ts) reads its triangle once and uses it at both ends of every interval. The next fit reads its rows again. At degree five that is nine requests of at most five steps each, which is too little to carry a table between fits.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.dScalar

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

One scaled forward difference per adjacent pair gives the rate of a scalar polynomial. [emitSupportLoft64](../../../src/internal/loft/emitSupportLoft64.ts) needs the growth of a face's support offset along a loft. Recovery needs three derivative orders of a planar section over a chart width in [prepareRecoveryPlanarSection](../../../../recovery/src/internal/conic-approximation/prepareRecoveryPlanarSection.ts). [differentiateBernsteinScalar](../../../src/internal/bernstein-polynomials/differentiateBernsteinScalar.ts) serves both with a row and a scale. A constant has the single zero coefficient, so its rate can still be evaluated.

[Line 51](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#L51) differentiates a ramp and a constant. The case passed locally.

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#differentiates and elevates scalar and vector coefficients without changing the curve`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A degree d above zero takes d differences and d + 1 coefficient reads. Pairing the row with a copied tail reads 2d coefficients and stores d more. No mesh or mass is requested or built.
- Shape construction: Applied. The derivative is a polynomial of one degree less, so no samples are needed.
- Spatial queries: Not applicable. Adjacent indices are the operands.
- Coupling: Applied. The previous coefficient is carried to the next difference, and nothing else is shared.
- Numerical decisions: Not applicable. The only test is for degree zero.
- Approximation: None is made. The derivative of a Bernstein polynomial has the coefficients `d * (c[i+1] - c[i])`. Each result has three roundings and lies within a relative 3u of the exact value, with u = 2^-53, unless it leaves the normal range. The copied-tail control performs the same operations and returns the same bits. A finite difference in the parameter would add a step error.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function returns a new row and keeps nothing. An interior control enters two differences, so an edit changes just these and an undo restores them. The support loft differentiates an offset once per interval edge and evaluates that row at every station. Recovery derives each order from the row of the order before it.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.elevate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Raising the degree of a vector polynomial keeps its curve, chart and ends. Recovery raises a chord to a cubic in [fitRecoveryBezierPolyline](../../../../recovery/src/internal/polyline-fitting/fitRecoveryBezierPolyline.ts), so that it can bound the distance to a fitted cubic control by control. [prepareBernsteinHermiteGrid](../../../src/internal/bernstein-polynomials/prepareBernsteinHermiteGrid.ts) raises end paths to the degree of their rates. [elevateBernsteinVector](../../../src/internal/bernstein-polynomials/elevateBernsteinVector.ts) refuses a reduction, because a lower degree cannot hold every curve.

[Line 51](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#L51) compares the raised path with the original. The case passed locally.

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#differentiates and elevates scalar and vector coefficients without changing the curve`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The step to degree n blends n − 1 triples with n − 1 weights. Raising the three coordinates separately forms 3(n − 1) weights and three projected rows. Equal degrees only copy. No mesh or mass is requested or built.
- Shape construction: Applied. The raised controls describe the same curve, so nothing is refitted.
- Spatial queries: Not applicable.
- Coupling: Applied. The three coordinates share one weight. Writing from the last control down leaves each predecessor unread until its final use, so one row suffices.
- Numerical decisions: Not applicable. The degree test compares integers.
- Approximation: None is made in real arithmetic. A step blends two controls no larger than M with weights that add to one and adds at most 4Mu to first order in u = 2^-53. Raising d to D therefore moves a control by at most 4(D − d)Mu. The coordinatewise control runs the same operations in the same order and returns the same bits. The two ends are copies and stay exact.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned triples are copies, also at an equal degree, so no edit of the result reaches the input. The function keeps nothing, and its result after an edit or an undo is the fresh one. The Hermite grid raises each end path once and reuses the raised row for its handle. The polyline fit raises each chord once, before its first span, and compares every candidate curve and every divided span with the same raised chord.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.elevateScalar

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The scalar recurrence raises a polynomial to the requested degree and refuses a reduction. Recovery brings basis functions and measured coordinates to one degree for a least-squares fit in [fitRecoveryTangentPiece](../../../../recovery/src/internal/compact-approximation/fitRecoveryTangentPiece.ts). Kinematics raises a cubic comfort term to the degree of its square in [comfortControls](../../../../kinematics/src/internal/motion-measuring/comfortControls.ts). [elevateBernsteinScalar](../../../src/internal/bernstein-polynomials/elevateBernsteinScalar.ts) reads only the row and the degree.

[Line 198](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#L198) raises a row by several degrees. The cited cases passed locally.

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#bounds reads, multi-step elevation, product convolution, and edit-undo parity`

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#scales, adds and multiplies coefficients at the resulting degree`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A target degree D takes one row of D + 1 entries. A new row at each step from degree d writes n + 1 entries for every n from d + 1 to D. The blends are the same. No mesh or mass is requested or built.
- Shape construction: Not applicable. The result is a coefficient row.
- Spatial queries: Not applicable.
- Coupling: Applied. Writing downward keeps the previous degree in place until both operands are read.
- Numerical decisions: Not applicable. The degree test compares integers.
- Approximation: None is made in real arithmetic. The bound of `elevate` holds per coefficient, 4(D − d)Mu for coefficients up to M and u = 2^-53. The control with a new row per step reads the same operands and returns the same bits. Both ends stay exact.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The row is new at every degree, including an unchanged one, and nothing outlives the call. The result after an edit or an undo is the fresh one. The fit raises each basis row and each coordinate once per span and reuses them for every equation of that span.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.product

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The product of two scalar polynomials has the summed degree, and binomial weights convolve the two rows. Kinematics squares the swing of a joint in [swingFaults](../../../../kinematics/src/internal/least-work/swingFaults.ts) and [sourceSwing](../../../../kinematics/src/internal/staging-reporting/sourceSwing.ts), and the distance of a coordinate from its comfortable value in [comfortControls](../../../../kinematics/src/internal/motion-measuring/comfortControls.ts). [multiplyBernsteinScalar](../../../src/internal/bernstein-polynomials/multiplyBernsteinScalar.ts) admits any two rows and names no motion.

[Line 198](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#L198) compares products with pointwise values. The cited cases passed locally.

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#bounds reads, multi-step elevation, product convolution, and edit-undo parity`

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#scales, adds and multiplies coefficients at the resulting degree`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Degrees m and n above zero visit (m + 1)(n + 1) pairs. Filling a Pascal row r takes floor(r / 2) steps. Asking for its entries one by one takes floor(r² / 4), which is more for every r from three on. A constant operand multiplies the other row directly and fills no Pascal row. No mesh or mass is requested or built.
- Shape construction: Applied. The coefficients of the product describe it completely, so no samples are fitted.
- Spatial queries: Not applicable.
- Coupling: Applied. Equal degrees share one Pascal row. The weight of a pair depends on nothing but its indices.
- Numerical decisions: Not applicable. The branches test degrees.
- Approximation: None is made in real arithmetic. The weights of one coefficient add to one. With u = 2^-53 a coefficient is therefore within (7 + min(m, n))u·max|a|·max|b| of the exact one, to first order. Multiplying the two values at a phase is the independent control and has the same limit in real arithmetic. The Pascal rows are finite up to a summed degree of 1029, and the callers use degree six.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The Pascal rows belong to one call. The motion callers square each cubic once per span and then subdivide the product, so no product is formed twice for one input. Nothing survives the call, and a restored input gives the first result again.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.productV

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A scalar and a vector polynomial over one chart give the coefficients of their product. This is binary64 math on Bernstein rows, the vector counterpart of `product`. [multiplyBernsteinVector](../../../src/internal/bernstein-polynomials/multiplyBernsteinVector.ts) reads the two rows only.

Any two degrees are admitted, and the result has their sum as its degree. The branches for a constant operand follow from the degree. A varying weight on a path and a constant factor are therefore the same request, and neither names a shape or a unit.

[Line 117](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#L117) checks a product worked out by hand. [Line 138](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#L138) compares a line times a quadratic path with the products of their values at three scales. [Line 198](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#L198) does the same for a quartic and a cubic path. The cited cases passed locally.

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#scales, adds and multiplies coefficients at the resulting degree`

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#preserves polynomial identities across scales, signs, and axes, and shows edge/refusal cases`

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#bounds reads, multi-step elevation, product convolution, and edit-undo parity`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Degrees above zero form one weight for each of (m + 1)(n + 1) pairs. Three scalar products form three weights per pair and fill the Pascal rows three times. No mesh or mass is requested or built.
- Shape construction: Applied. The result is the exact product curve in coefficient form, without samples.
- Spatial queries: Not applicable.
- Coupling: Applied. One pair weight serves the three coordinates, which are otherwise independent.
- Numerical decisions: Not applicable. The branches test degrees.
- Approximation: None is made in real arithmetic. Each coordinate runs the operations of the scalar product in the same order, so the three separate products return the same bits. The bound stated under `product` holds per coordinate.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The Pascal rows and the pair weights serve the three coordinates within one call and end with it. A constant operand prepares no row. The returned triples are new, so an edited and restored input gives the first result again.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.scalar

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The reader returns a scalar polynomial at a phase. [planSupportLoft64](../../../src/internal/loft/planSupportLoft64.ts) and [emitSupportLoft64](../../../src/internal/loft/emitSupportLoft64.ts) read section centres, support offsets and their growth. Recovery reads fitted image curves in [evaluateRecoveryCompactCurve](../../../../recovery/src/internal/compact-approximation/evaluateRecoveryCompactCurve.ts) and planar sources in [prepareRecoveryPlanarSource](../../../../recovery/src/internal/conic-approximation/prepareRecoveryPlanarSource.ts). [evaluateBernsteinScalar](../../../src/internal/bernstein-polynomials/evaluateBernsteinScalar.ts) branches on the degree alone.

[Line 26](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#L26) reads degrees up to four. The case passed locally.

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#evaluates scalar and vector polynomials through quartic degree and copies endpoints`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. An end reads one coefficient. The full reduction spends d(d + 1)/2 blends there for degree d. Degrees up to three allocate nothing, while the general reduction copies d + 1 coefficients. No mesh or mass is requested or built.
- Shape construction: Not applicable. One ordinate is returned.
- Spatial queries: Not applicable. The caller supplies the phase.
- Coupling: Applied. Each blend uses two neighbours of the level before, and the short degrees keep that order.
- Numerical decisions: Reviewed. The one decision detects an overflowing difference and then weighs the two ends separately, so opposite extreme coefficients still give a finite value.
- Approximation: None is made in real arithmetic. For a phase in [0, 1] and coefficients up to M, a blend adds at most 5Mu with u = 2^-53, so the value is within 5dMu to first order. The short degrees run the blends of the general reduction and return its bits inside the chart. At the ends the reader returns the coefficient itself, where the reduction could round.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A read keeps nothing and never writes to its coefficients, because the general branch reduces its own copy. The callers prepare a curve once and read it at many phases. An edited coefficient acts on the next read, and undoing it restores the value.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.scale

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A vector polynomial and a factor give the polynomial whose every value is scaled by the factor. This is binary64 math on a Bernstein row of any degree. [scaleBernsteinVector](../../../src/internal/bernstein-polynomials/scaleBernsteinVector.ts) has no threshold and no branch.

Two calculations in Geometry read it for different reasons. [Curve grids](../../../src/internal/curve/engineCurveGrid64/tessellate.ts) convert the control rows of a surface piece from millimetres to metres. [multiplyBernsteinVector](../../../src/internal/bernstein-polynomials/multiplyBernsteinVector.ts) uses it for a constant scalar polynomial. The meaning of the factor stays with them.

[Line 117](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#L117) scales a single control. [Line 138](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#L138) compares a quadratic path times a negative factor with its scaled values at three scales. Both cases passed locally.

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#scales, adds and multiplies coefficients at the resulting degree`

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#preserves polynomial identities across scales, signs, and axes, and shows edge/refusal cases`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. N triples take 3N products and N new triples. Convolving with a constant polynomial would add N weights and three Pascal rows. No mesh or mass is requested or built.
- Shape construction: Not applicable. The path keeps its degree and is not sampled.
- Spatial queries: Not applicable.
- Coupling: Applied. The coordinates share the factor and nothing else.
- Numerical decisions: Not applicable. No sign or tolerance is tested.
- Approximation: None is made. Each coordinate is one rounded product. The convolution would multiply by a weight of exactly one first, so both give the same bits.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function returns new triples and keeps nothing. Every control is part of the result, so preparation could save no read. The curve grid scales the 16 controls of a surface piece once instead of every vertex and partial that it reads from them. The result depends on the path and the factor alone, and restoring either restores it.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.tangent

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The derivative of a degree d path has d scaled control differences, and that of a constant has no control. Recovery needs the speed and the acceleration of a curve for two unrelated requests. [locateRecoveryCubicPoint](../../../../recovery/src/internal/level-sections/locateRecoveryCubicPoint.ts) finds the parameter of a mesh vertex on a section curve, and [fitRecoveryBezierPolyline](../../../../recovery/src/internal/polyline-fitting/fitRecoveryBezierPolyline.ts) moves a cubic towards measured points. [differentiateBernsteinVector](../../../src/internal/bernstein-polynomials/differentiateBernsteinVector.ts) reads a path and a chart factor.

[Line 51](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#L51) differentiates a ramp and a constant. The case passed locally.

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#differentiates and elevates scalar and vector coefficients without changing the curve`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A degree d above zero reads d + 1 controls and writes d triples. Pairing the path with its copied tail reads 2d controls and allocates d difference triples before it scales them. No mesh or mass is requested or built.
- Shape construction: Applied. The derivative is itself a Bernstein path, so no samples are needed.
- Spatial queries: Not applicable.
- Coupling: Applied. The degree and the chart factor are multiplied once for all coordinates.
- Numerical decisions: Not applicable. The only test is for a constant.
- Approximation: None is made. Each coordinate has three roundings and lies within a relative 3u of the exact derivative control, with u = 2^-53, unless it leaves the normal range. The two-pass control multiplies the same difference by the same factor and returns the same bits.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function returns new triples and keeps nothing. The callers differentiate a path once. [prepareRecoveryCubicJet](../../../../recovery/src/internal/level-sections/prepareRecoveryCubicJet.ts) derives the speed and acceleration of a section curve for all points located on it. The polyline fit carries the derivative of an accepted curve into its next step. An interior control enters two differences, so an edit changes just these and an undo restores them.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.value

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The reader returns a new point of a vector path at a phase. Geometry places the [boundary ends](../../../src/internal/curve/engineCurve/prepareBicubicAtlasBoundary64.ts) of atlas patches with it. Recovery reads event curves in [prepareRecoveryEventCurve](../../../../recovery/src/internal/event-curves/prepareRecoveryEventCurve.ts), section points in [locateRecoveryCubicPoint](../../../../recovery/src/internal/level-sections/locateRecoveryCubicPoint.ts) and image lofts in [compileRecoveryImageLoft](../../../../recovery/src/internal/loft-compilation/compileRecoveryImageLoft.ts). [evaluateBernsteinVector](../../../src/internal/bernstein-polynomials/evaluateBernsteinVector.ts) depends on the controls and the phase alone.

[Line 198](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#L198) counts the reads at an end. The cited cases passed locally.

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#bounds reads, multi-step elevation, product convolution, and edit-undo parity`

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#evaluates scalar and vector polynomials through quartic degree and copies endpoints`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. An end copies one control, where the full reduction spends d(d + 1)/2 vector blends. A cubic allocates only its result, while a working row copies four controls. Other degrees copy d + 1 controls once, against d(d + 1)/2 triples for a new row per level. No mesh or mass is requested or built.
- Shape construction: Not applicable. One point is returned.
- Spatial queries: Not applicable. The caller supplies the phase.
- Coupling: Applied. The coordinates share the phase and are reduced separately.
- Numerical decisions: Reviewed. The only decision detects an overflowing coordinate difference and then weighs the ends separately.
- Approximation: None is made in real arithmetic. The bound stated under `scalar` holds per coordinate, 5dMu to first order. [evaluateCubicScalar](../../../src/internal/bernstein-polynomials/evaluateCubicScalar.ts) runs the blends of the working row in the same order, so the cubic branch returns the bits of the general one.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A read keeps nothing and returns a new point. The working row is a copy, so neither a later probe nor an edit of the result can reach the controls. The callers prepare a path once and keep the points they need again. In the polyline fit, the points of a candidate curve at its parameters serve the sum of squares, the slide, the error and the next step. A search for a point on a section curve starts from the point its sampling already read. An edited control acts on the next read, and undoing it restores the point.

- satisfied: true
