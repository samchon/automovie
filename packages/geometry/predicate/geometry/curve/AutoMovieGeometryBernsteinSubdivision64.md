# src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts#AutoMovieGeometryBernsteinSubdivision64.restrict

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The restricted vector path follows the parent at a+(b−a)t. Invalid, reversed and empty subintervals refuse before subdivision.

Source and cases include [AutoMovieGeometryBernsteinSubdivision64.restrict](../../../src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts), [restrictBernsteinVector](../../../src/internal/bernstein-polynomials/restrictBernsteinVector.ts) and [AutoMovieGeometryBernsteinSubdivision64.test.ts, line 32](../../../src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts#L32).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts#splits, restricts and trisects vector and scalar Bernstein polynomials across scales`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: An interior interval uses two splits, a prefix or suffix uses one, and the full chart needs a detached copy. A suffix now avoids copying N input triples before the split. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Preserve the parent degree and return independent triples on the restricted interval.
- Spatial queries: Use ordered chart endpoints, without looking up points in space.
- Coupling: After cutting the prefix at b the lower cut is local to that prefix at a/b.
- Numerical decisions: Compare the midpoint of [0.2,0.8] and the narrow prefix with independent parent values. Ordered bounds are direct chart comparisons, with no tolerance enlargement.
- Approximation: Check the mapped parent on narrow intervals where rounding of the second cut is most visible.

The work comparison for `restrict` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prefix at b supplies the local chart for a/b. Count source reads for a suffix and compare all components after a change to one parent control and undo. Current evidence does not establish the full reuse and invalidation comparison for `restrict`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts#AutoMovieGeometryBernsteinSubdivision64.restrictS

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Scalar support offsets are restricted to the interval requested by the loft planner. The full interval returns a copy.

Source and cases include [AutoMovieGeometryBernsteinSubdivision64.restrictS](../../../src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts), [restrictBernsteinScalar](../../../src/internal/bernstein-polynomials/restrictBernsteinScalar.ts) and [AutoMovieGeometryBernsteinSubdivision64.test.ts, line 32](../../../src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts#L32).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts#splits, restricts and trisects vector and scalar Bernstein polynomials across scales`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For each interior split on N controls, the scalar recurrence needs N(N−1)/2 blends. Packing [x,0,0] required three times that work. A suffix also avoids a preliminary row copy. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: A scalar restriction is a new row on the selected interval.
- Spatial queries: No geometry is searched. Interval order is part of admission.
- Coupling: The first cut changes the chart for the second. Full-range and one-sided cases skip unnecessary cuts.
- Numerical decisions: Check [0.999,1], both original endpoints and reversed bounds. Compare support values with the parent polynomial at the mapped phase before relying on a subsequent sign decision.
- Approximation: The restriction preserves the polynomial law in real arithmetic. Compare scalar error before any support decision.

The work comparison for `restrictS` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The second cut reads the first cut’s prefix. The full-chart proxy expects exactly N source reads. Check storage and restored coefficients after editing a middle control. Current evidence does not establish the full reuse and invalidation comparison for `restrictS`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts#AutoMovieGeometryBernsteinSubdivision64.split

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

De Casteljau subdivision produces two independent XYZ paths that meet at the split point, including at an original endpoint.

Source and cases include [AutoMovieGeometryBernsteinSubdivision64.split](../../../src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts), [splitBernsteinVector](../../../src/internal/bernstein-polynomials/splitBernsteinVector.ts) and [AutoMovieGeometryBernsteinSubdivision64.test.ts, line 12](../../../src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts#L12).

The earlier engine suite passed. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts#one input scan splits high degrees into independent endpoint and seam controls`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For N controls, the working row becomes the right child and the N copied left entries form the other. The old implementation cloned another N triples and reversed the right edge. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Both children retain degree and meet at the last point of the de Casteljau triangle.
- Spatial queries: The triangle has a fixed reduction order determined by degree.
- Coupling: The left edge is copied before each reduction and the retiring right edge no longer participates.
- Numerical decisions: At N=8 and 16 the public midpoint is the analytic point on a line. Compare both child parameterizations and ensure writing one seam control never moves the other.
- Approximation: Compare the mapped child endpoints and interiors with the parent. No line segments replace the input curve.

The work comparison for `split` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

After each level the retired last entry already occupies the right position. Check N parent reads at the midpoint, at each endpoint and after undoing a seam edit. Current evidence does not establish the full reuse and invalidation comparison for `split`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts#AutoMovieGeometryBernsteinSubdivision64.splitS

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A scalar split produces the two Bernstein rows on either side of the requested parameter, with a repeated endpoint for a zero-length side.

Source and cases include [AutoMovieGeometryBernsteinSubdivision64.splitS](../../../src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts), [splitBernsteinScalar](../../../src/internal/bernstein-polynomials/splitBernsteinScalar.ts) and [AutoMovieGeometryBernsteinSubdivision64.test.ts, line 32](../../../src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts#L32).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts#splits, restricts and trisects vector and scalar Bernstein polynomials across scales`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The two N-entry outputs are also working storage. One interior split uses N(N−1)/2 scalar blends, against three times as many component blends when routed through vectors. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: The two edge rows define scalar polynomials of the original degree.
- Spatial queries: The split is a chart operation with no geometric candidate tests.
- Coupling: One active prefix yields both outputs. The right boundary is already in final order.
- Numerical decisions: For a quadratic square at one half the children have controls [0,0,1/4] and [1/4,1/2,1]. Compare both seams and the zero and one cuts separately.
- Approximation: Check the two child laws on either side of the cut against direct scalar evaluation.

The work comparison for `splitS` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Only the active prefix of the copied right child changes. Compare both children with a fresh split after editing the degree-five input and restoring it. Current evidence does not establish the full reuse and invalidation comparison for `splitS`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts#AutoMovieGeometryBernsteinSubdivision64.thirds

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Three consecutive vector paths cover the parent chart, with a shared geometric seam at each third.

Source and cases include [AutoMovieGeometryBernsteinSubdivision64.thirds](../../../src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts), [thirdBernsteinVector](../../../src/internal/bernstein-polynomials/thirdBernsteinVector.ts) and [AutoMovieGeometryBernsteinSubdivision64.test.ts, line 32](../../../src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts#L32).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts#splits, restricts and trisects vector and scalar Bernstein polynomials across scales`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Split at one third and bisect the tail. Two triangular reductions replace four reductions for separately restricting the prefix, middle and suffix. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Three paths retain the original degree and their two shared endpoints.
- Spatial queries: The cuts follow parameter order, independent of spatial length.
- Coupling: The first cut supplies the tail for the second. Bisecting that tail fixes the second seam.
- Numerical decisions: At local phase 0.4 compare each piece with the parent at (piece+0.4)/3. Include the error of representing one third in binary64.
- Approximation: The rounded representation of one third affects the mapped parameter. Include it in the seam error.

The work comparison for `thirds` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The tail feeds the second split only. Mutate its outputs independently and compare all three restored pieces against a fresh trisection. Current evidence does not establish the full reuse and invalidation comparison for `thirds`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts#AutoMovieGeometryBernsteinSubdivision64.thirdsS

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The scalar thirds retain degree and ordering for constants and varying polynomials.

Source and cases include [AutoMovieGeometryBernsteinSubdivision64.thirdsS](../../../src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.ts), [thirdBernsteinScalar](../../../src/internal/bernstein-polynomials/thirdBernsteinScalar.ts) and [AutoMovieGeometryBernsteinSubdivision64.test.ts, line 32](../../../src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts#L32).

The earlier record reports 30 of 30 passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryBernsteinSubdivision64.test.ts#splits, restricts and trisects vector and scalar Bernstein polynomials across scales`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Two scalar splits on N controls cost N(N−1) blends. The former two vector splits used 3N(N−1) component blends and projected every result back to scalars. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Three scalar coefficient arrays cover consecutive thirds without vector projection.
- Spatial queries: The chart fixes the cuts. No spatial search supplies the breakpoints.
- Coupling: Only the remaining two-thirds interval is bisected after the first split.
- Numerical decisions: Use t squared as an independent control for the three quadratics, then check the degree-five parent at mapped interior phases and both shared endpoints.
- Approximation: Compare each scalar row with its mapped generating polynomial close to both internal boundaries.

The work comparison for `thirdsS` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

No vector projection or prepared table survives the call. Compare a changed scalar coefficient and its restoration on all three pieces, including the last tail. Current evidence does not establish the full reuse and invalidation comparison for `thirdsS`.

- satisfied: false
