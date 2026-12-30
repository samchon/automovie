# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.add

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Vector addition aligns degrees before combining controls. Equal-length paths and a constant added to a line exercise different elevation branches.

Source and cases include [AutoMovieGeometryBernsteinAlgebra64.add](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts), [addBernsteinVector](../../../src/internal/bernstein-polynomials/addBernsteinVector.ts) and [AutoMovieGeometryBernsteinAlgebra64.test.ts, line 198](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#L198).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#bounds reads, multi-step elevation, product convolution, and edit-undo parity`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For N aligned triples write N results. Direct scaled addition eliminates the N intermediate scaled triples in the former add-after-scale loop. Elevate only the shorter operand. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: The elevated vector rows retain their degree and require no refit or triangles.
- Spatial queries: Indices pair coefficients of equal degree, independent of spatial proximity.
- Coupling: After degree alignment each coordinate uses its own scaled sum.
- Numerical decisions: Compare each resulting coordinate with the sum of independently evaluated inputs, including a negative factor and different degrees.
- Approximation: The target law is the sum of the two curves. Include elevation and scaled-add rounding in the comparison.

The work comparison for `add` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The result owns each triple. Count three reads of the tracked three-control operand, then change one coefficient and compare restored outputs with the original. Current evidence does not establish the full reuse and invalidation comparison for `add`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.addS

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The scalar sum uses the maximum operand degree, with an optional scale on the second polynomial.

Source and cases include [AutoMovieGeometryBernsteinAlgebra64.addS](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts), [addBernsteinScalar](../../../src/internal/bernstein-polynomials/addBernsteinScalar.ts) and [AutoMovieGeometryBernsteinAlgebra64.test.ts, line 198](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#L198).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#bounds reads, multi-step elevation, product convolution, and edit-undo parity`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Two N-control rows require N products and N additions with no alignment copies. Elevating both rows to their existing degree would also copy 2N scalars. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: The scalar result is another control row without a sample grid.
- Spatial queries: An index identifies both terms. There is no spatial pruning.
- Coupling: Only the shorter input requires alignment before componentwise addition.
- Numerical decisions: Use the equal-degree control [1,2,3,4] plus twice its reverse and a mixed-degree constant to check scale and degree separately.
- Approximation: Evaluate the resulting scalar polynomial against the weighted input sum. No fitted curve replaces it.

The work comparison for `addS` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Only a short row needs a temporary elevation. Check four source reads in the equal-degree case and isolation after changing the output array. Current evidence does not establish the full reuse and invalidation comparison for `addS`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.choose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The coefficient for integer indices supplies weights for scalar and vector Bernstein convolution. Both edges of the same Pascal row share the symmetry rule.

Source and cases include [AutoMovieGeometryBernsteinAlgebra64.choose](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts), [binomialCoefficient](../../../src/internal/bernstein-polynomials/binomialCoefficient.ts) and [AutoMovieGeometryBernsteinAlgebra64.test.ts, line 9](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#L9).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#rounds each Pascal coefficient once, even past the safe integer limit`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A single request takes at most min(k,n−k) recurrence steps. At the far edge a forward-only computation takes k. Product preparation fills both halves of each distinct row in one traversal. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: The result counts subsets. No curve is constructed here.
- Spatial queries: Symmetry chooses the shorter recurrence without geometric tests.
- Coupling: Each integer quotient uses the previous coefficient. A centre value also supplies its reflected index.
- Numerical decisions: Multiply before division while the integer numerator is safe. Continue with integer arithmetic beyond it. Compare 11 choose 5, central coefficients past 53 bits and the overflow case against exact integers.
- Approximation: The integer result is rounded to binary64. Overflow depends on the coefficient, independently of any later product.

The work comparison for `choose` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A direct coefficient needs no table. The convolution owns any filled row. Check alternating small and large degrees and verify that no partial row escapes to another product. Current evidence does not establish the full reuse and invalidation comparison for `choose`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.dScalar

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

One scaled forward difference per adjacent control gives the scalar rate. A constant has the single zero coefficient.

Source and cases include [AutoMovieGeometryBernsteinAlgebra64.dScalar](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts), [differentiateBernsteinScalar](../../../src/internal/bernstein-polynomials/differentiateBernsteinScalar.ts) and [AutoMovieGeometryBernsteinAlgebra64.test.ts, line 51](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#L51).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#differentiates and elevates scalar and vector coefficients without changing the curve`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A degree d above zero takes d differences and d+1 input reads, against 2d reads and d temporary entries for a copied tail. A constant bypasses the loop. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Each adjacent difference supplies one control in the derivative row.
- Spatial queries: Adjacent indices determine the operands without a search.
- Coupling: The common degree scales all forward differences. A constant has the zero derivative.
- Numerical decisions: The public ramp has four equal rates. Compare a nonuniform quadratic and scaled derivative with the analytic polynomial, preserving the order of multiplication.
- Approximation: The target derivative follows from differentiating the basis. No finite-difference step in parameter space is needed.

The work comparison for `dScalar` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One previous coefficient suffices between adjacent differences. Edit an interior control and require changes only to its two incident differences, then compare undo with fresh differentiation. Current evidence does not establish the full reuse and invalidation comparison for `dScalar`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.elevate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Raising a vector polynomial preserves its chart and endpoints. Degree reduction is outside this operation.

Source and cases include [AutoMovieGeometryBernsteinAlgebra64.elevate](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts), [elevateBernsteinVector](../../../src/internal/bernstein-polynomials/elevateBernsteinVector.ts) and [AutoMovieGeometryBernsteinAlgebra64.test.ts, line 51](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#L51).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#differentiates and elevates scalar and vector coefficients without changing the curve`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: At degree step n, blend n−1 triples with n−1 shared weights. Three independent scalar elevations would form 3(n−1) weights and three projected arrays. Equal degree only clones. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: The elevated control polygon represents the same vector path at a higher degree.
- Spatial queries: A backward traversal preserves both neighbouring inputs without a spatial index.
- Coupling: The interpolation weight for a control is shared across the three components.
- Numerical decisions: Check each raised coordinate against an independently evaluated original at endpoints and interior points. The descending update preserves the old predecessor until its final use.
- Approximation: Compare the original and elevated paths through repeated degree changes, including accumulated rounding.

The work comparison for `elevate` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The owned row grows by one copied endpoint per step. Mutate a raised control and check isolation of both the original and the adjacent output after a fresh call. Current evidence does not establish the full reuse and invalidation comparison for `elevate`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.elevateScalar

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The scalar recurrence raises a polynomial to the requested degree, retaining its two endpoint values and refusing reduction.

Source and cases include [AutoMovieGeometryBernsteinAlgebra64.elevateScalar](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts), [elevateBernsteinScalar](../../../src/internal/bernstein-polynomials/elevateBernsteinScalar.ts) and [AutoMovieGeometryBernsteinAlgebra64.test.ts, line 198](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#L198).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#bounds reads, multi-step elevation, product convolution, and edit-undo parity`

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#scales, adds and multiplies coefficients at the resulting degree`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Allocate D+1 entries once for a target degree D. From d to D the recurrence performs the sum of n−1 blends for n=d+1 through D. Allocating a row at each step writes every intermediate endpoint again. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: The endpoints survive each elevation step while interior controls change.
- Spatial queries: The destination index determines the two adjacent controls.
- Coupling: Descending writes preserve the previous degree until both operands have been read.
- Numerical decisions: Compare [1,−3,5] raised to degree eight with its explicit quadratic at the public sample phases and at the two endpoints.
- Approximation: Degree elevation is a polynomial identity over the reals. Repeated rounded blends need an error comparison.

The work comparison for `elevateScalar` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A descending update reuses one private array. Check a same-degree copy, a changed middle coefficient and restoration without retaining an earlier row. Current evidence does not establish the full reuse and invalidation comparison for `elevateScalar`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.product

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The scalar product convolves the two Bernstein rows with binomial weights at the summed degree.

Source and cases include [AutoMovieGeometryBernsteinAlgebra64.product](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts), [multiplyBernsteinScalar](../../../src/internal/bernstein-polynomials/multiplyBernsteinScalar.ts), [binomialRow](../../../src/internal/bernstein-polynomials/binomialRow.ts) and [AutoMovieGeometryBernsteinAlgebra64.test.ts, line 198](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#L198).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#bounds reads, multi-step elevation, product convolution, and edit-undo parity`

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#scales, adds and multiplies coefficients at the resulting degree`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: With positive degrees m and n, visit exactly (m+1)(n+1) pairs. Each distinct Pascal row r takes floor(r/2) recurrence steps. Recomputing each entry separately costs the sum of min(i,r−i), which exceeds that bound for r at least three. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: The result degree is the sum of the input degrees. No point samples enter the convolution.
- Spatial queries: Pairs contribute by the sum of their indices, without candidate pruning.
- Coupling: The binomial weight depends on both input degrees and the resulting index. Equal degrees can share a row.
- Numerical decisions: Compare degree four times degree three with independent pointwise products, including cancellation. The table stores rounded coefficients, so representable intermediate products still matter.
- Approximation: The polynomial product is the control law. Check any nonfinite intermediate weight before treating the output as bounded.

The work comparison for `product` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Equal degrees share one numerator row. With a constant operand every weight is one, so a direct scale skips all Pascal rows. Count row creation and retained bytes as well as terms on repeated and edited inputs. Current evidence does not establish the full reuse and invalidation comparison for `product`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.productV

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A scalar times a vector polynomial produces three component products in the same degree and chart.

Source and cases include [AutoMovieGeometryBernsteinAlgebra64.productV](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts), [multiplyBernsteinVector](../../../src/internal/bernstein-polynomials/multiplyBernsteinVector.ts), [binomialRow](../../../src/internal/bernstein-polynomials/binomialRow.ts) and [AutoMovieGeometryBernsteinAlgebra64.test.ts, line 198](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#L198).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#bounds reads, multi-step elevation, product convolution, and edit-undo parity`

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#scales, adds and multiplies coefficients at the resulting degree`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For positive degrees each of (m+1)(n+1) pairs forms one scalar weight. Three independent scalar convolutions form three weights per pair. Pascal preparation scans each distinct half-row once. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: A scalar polynomial scales the vector path pointwise without changing its parameterization.
- Spatial queries: A result index receives all valid coefficient pairs. There are no spatial candidates.
- Coupling: One pair weight feeds all three vector coordinates. Independent channels need no solve.
- Numerical decisions: Check the three coordinates against the corresponding scalar products at common phases. A factor of zero and opposite signs exercise cancellation and sign propagation.
- Approximation: Compare with multiplying the scalar and vector values after independent evaluation, including weight rounding.

The work comparison for `productV` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The local binomial rows and denominator serve all coordinates. When either degree is zero, scale directly and prepare no binomial rows. Change one vector component, then restore it and compare all three returned coefficient streams. Current evidence does not establish the full reuse and invalidation comparison for `productV`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.scalar

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The scalar reader evaluates a constant through a general-degree Bernstein row at a supplied parameter, preserving the supplied endpoints.

Source and cases include [AutoMovieGeometryBernsteinAlgebra64.scalar](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts), [evaluateBernsteinScalar](../../../src/internal/bernstein-polynomials/evaluateBernsteinScalar.ts) and [AutoMovieGeometryBernsteinAlgebra64.test.ts, line 26](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#L26).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#evaluates scalar and vector polynomials through quartic degree and copies endpoints`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Each endpoint takes one read. At an interior phase the triangular recurrence uses d(d+1)/2 blends for degree d. Degrees through three avoid the general scratch array. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: A single ordinate needs no array of sampled points.
- Spatial queries: The requested parameter selects a reduction, without a span search.
- Coupling: Each reduction consumes adjacent values from the same prior level. The cubic specialization follows the same order.
- Numerical decisions: The scalar and cubic branches use the weighted form when endpoint subtraction overflows. Check opposite extreme controls at one half and the one-hot polynomial t to the power d.
- Approximation: The polynomial itself supplies the reference. Compare rounded blends near cancellation and both endpoints.

The work comparison for `scalar` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The general branch reduces one owned row. Alternate cubic and higher-degree reads after a coefficient edit to expose contamination or mutation. Current evidence does not establish the full reuse and invalidation comparison for `scalar`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.scale

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A single scalar changes each coefficient of a vector field without changing degree or sampling the path.

Source and cases include [AutoMovieGeometryBernsteinAlgebra64.scale](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts), [scaleBernsteinVector](../../../src/internal/bernstein-polynomials/scaleBernsteinVector.ts) and [AutoMovieGeometryBernsteinAlgebra64.test.ts, line 117](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#L117).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#scales, adds and multiplies coefficients at the resulting degree`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: N input triples produce N detached triples with 3N products. Degree elevation, face construction and mass aggregation have no role. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: All control vectors retain their indices and degree.
- Spatial queries: The fixed multiplier applies to every component without any proximity test.
- Coupling: One factor is common to all triples. Different points have no dependency.
- Numerical decisions: The public zero factor distinguishes signed zeros. Compare positive and negative factors with direct coordinate products, including a constant path.
- Approximation: Compare evaluation of the scaled controls with scaling after evaluation. Their rounding order can differ.

The work comparison for `scale` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

No probe index can avoid reading the requested coefficient stream. Reuse the input across two factors and verify the first output after mutating the second. Current evidence does not establish the full reuse and invalidation comparison for `scale`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.tangent

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The vector derivative maps a degree d path to d scaled control differences. A constant returns an empty vector row.

Source and cases include [AutoMovieGeometryBernsteinAlgebra64.tangent](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts), [differentiateBernsteinVector](../../../src/internal/bernstein-polynomials/differentiateBernsteinVector.ts) and [AutoMovieGeometryBernsteinAlgebra64.test.ts, line 51](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#L51).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#differentiates and elevates scalar and vector coefficients without changing the curve`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For d positive, read d+1 tuples once, compute d times the scale once and write d results. The copied-tail version read 2d source tuples and allocated d difference triples before scaling. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: There is one vector coefficient per adjacent pair for a nonconstant curve.
- Spatial queries: A direct ordered pass forms the derivative without candidate selection.
- Coupling: Coordinate differences share the degree and requested gain. No neighbouring output is needed.
- Numerical decisions: Check a cubic ramp, a constant and a nonuniform derivative against componentwise polynomial derivatives. Keep the vector constant convention separate from the scalar one.
- Approximation: The analytic derivative determines the expected values even at endpoints. A sampled secant is insufficient there.

The work comparison for `tangent` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Carry one control forward. An interior edit has two incident differences. Count the reads and verify unchanged endpoints after restoring the control. Current evidence does not establish the full reuse and invalidation comparison for `tangent`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts#AutoMovieGeometryBernsteinAlgebra64.value

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The value reader interpolates complete XYZ coefficients and returns a detached point for both endpoint and interior probes.

Source and cases include [AutoMovieGeometryBernsteinAlgebra64.value](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.ts), [evaluateBernsteinVector](../../../src/internal/bernstein-polynomials/evaluateBernsteinVector.ts) and [AutoMovieGeometryBernsteinAlgebra64.test.ts, line 198](../../../src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#L198).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#bounds reads, multi-step elevation, product convolution, and edit-undo parity`

`src/geometry/curve/AutoMovieGeometryBernsteinAlgebra64.test.ts#evaluates scalar and vector polynomials through quartic degree and copies endpoints`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One endpoint reads one triple. Inside a degree d path, d+1 copied controls support d(d+1)/2 vector blends. Allocating a fresh row per level would allocate that many extra triples. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Only one point is evaluated. No face or tangent is needed.
- Spatial queries: The reduction follows coefficient order, without a nearest-point query.
- Coupling: The coordinates share a parameter but evolve independently in each working row.
- Numerical decisions: Compare the quartic and product curves with independent coordinate formulas. Opposite extreme endpoints exercise the weighted branch of the coordinate blend.
- Approximation: Use the Bernstein basis sum as a separate reference for the rounded de Casteljau result.

The work comparison for `value` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The active prefix shrinks in the local row. Check the one-read endpoint proxy and mutate the result before a later probe to ensure that the input was never used for scratch. Current evidence does not establish the full reuse and invalidation comparison for `value`.

- satisfied: false

