# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A normalized arc-length phase selects an edge of the closed polygon, including its last-to-first edge. Negative phases wrap onto the same chart.

Source and cases include [AutoMovieGeometryContourLoftCurves64.at](../../../src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts), [engineContourLoftCurves64](../../../src/internal/loft/engineContourLoftCurves64.ts), [at](../../../src/internal/loft/engineContourLoftCurves64/at.ts) and [AutoMovieGeometryContourLoftCurves64.test.ts, line 262](../../../src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#L262).

The earlier record reports 71 cases in 15 files passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#bounds binary-search at, O(n+count) monotonic sample sweep, early-exit hasArea, adaptive partition/tessellate residuals and edit/undo parity`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The public prefix bound is ⌈log₂n⌉+4 reads including interpolation. Compare a phase near the end with a linear walk over all n edge lengths. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Interpolate one point on the selected edge, wrapping the final index to zero.
- Spatial queries: locateSpan bisects the ordered prefix chart. Compare its tie choice with the last prefix at or below the wrapped target.
- Coupling: The segment length and offset use the same two consecutive prefixes. A zero interval chooses the start point.
- Numerical decisions: Compare −0.125 and 0.875 with direct traversal and analytic interpolation on a rectangle. Check a repeated point and the closing seam, including a zero-width fallback.
- Approximation: Check the interpolated witness against the source segment. Error relative to an original smooth contour belongs to its tessellator.

The work comparison for `at` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The query borrows the chart’s cumulative lengths and two vertices. Recompute the chart after a point edit and compare repeated probes after undo with direct traversal. Current evidence does not establish the full reuse and invalidation comparison for `at`.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.centroid

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The sample centre is the arithmetic mean in the common frame. An empty set cannot supply a centre. Uneven sampling intentionally affects the mean.

Source and cases include [AutoMovieGeometryContourLoftCurves64.centroid](../../../src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts), [engineContourLoftCurves64](../../../src/internal/loft/engineContourLoftCurves64.ts), [centroid](../../../src/internal/loft/engineContourLoftCurves64/centroid.ts) and [AutoMovieGeometryContourLoftCurves64.test.ts, line 48](../../../src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#L48).

The earlier record reports 71 cases in 15 files passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#averages finite samples despite cancellation or an overflowing partial sum`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For n points align at most 3n nonzero components on integer grids and perform three rounded divisions. No triangulation or area weighting is needed. Compare with accumulating full exact fractions at each step. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: The arithmetic mean of points requires no area or volume calculation.
- Spatial queries: Every sample contributes equally. A proximity index cannot remove a point.
- Coupling: Align each coordinate’s dyadics independently before dividing by the common count.
- Numerical decisions: Check opposite maximum values, repeated equal coordinates and a small residual with an integer sum divided by the sample count. Ordinary sequential addition can overflow before division.
- Approximation: Check one final quotient rounding per coordinate. An arc-length centre additionally depends on the caller’s sampling.

The work comparison for `centroid` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Three local accumulators depend on every sample. Reorder the array and compare results, then change and restore a single coordinate to expose stale partial sums. Current evidence does not establish the full reuse and invalidation comparison for `centroid`.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.controls

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A materialized leaf supplies its cubic controls. A compact leaf supplies an immutable original, a depth and a high-bit-first half path. These two forms must describe the same restriction.

Source and cases include [AutoMovieGeometryContourLoftCurves64.controls](../../../src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts), [engineContourLoftCurves64](../../../src/internal/loft/engineContourLoftCurves64.ts), [controls](../../../src/internal/loft/engineContourLoftCurves64/controls.ts) and [AutoMovieGeometryContourLoftCurves64.test.ts, line 104](../../../src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#L104) and [materialization cases](../../../src/internal/loft/engineContourLoftCurves64/controls.test.ts).

The earlier record reports 71 cases in 15 files passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#bounds binary ancestry and refuses malformed leaf paths and chord limits`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A depth d path takes d midpoint splits on first materialization and zero on a retained net. Expanding all half paths would visit 2^d−1 internal nodes. The sibling generated by each two-sided split remains an allocation cost. Count the requested construction separately from mesh emission and mass aggregation, neither of which this step requests.
- Shape construction: Each half choice restricts the four controls without constructing a sampled polyline.
- Spatial queries: The high-to-low path bits select children. No spatial bounds are needed.
- Coupling: A deeper choice operates on the restriction created by the previous choice.
- Numerical decisions: Compare thirty right choices on a line with the start 3−3/2^30. Reject negative, fractional and out-of-range paths before shifting. Compare curved restrictions with the mapped parent polynomial.
- Approximation: Compare the reconstructed child with the mapped original cubic, accounting for rounding after each midpoint.

The work comparison for `controls` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The declared leaf.net is written on first use and the public case requires object identity on the next use. An edited source or ancestry needs a new leaf. Reusing a materialized leaf after altering its path would return stale controls. Current evidence does not establish the full reuse and invalidation comparison for `controls`.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.curve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

An ordered polygon defines an arc-length chart in the original spatial units. Closure contributes the final edge even when the caller omits a repeated starting point.

Source and cases include [AutoMovieGeometryContourLoftCurves64.curve](../../../src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts), [engineContourLoftCurves64](../../../src/internal/loft/engineContourLoftCurves64.ts), [curve](../../../src/internal/loft/engineContourLoftCurves64/curve.ts) and [AutoMovieGeometryContourLoftCurves64.test.ts, line 133](../../../src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#L133).

The earlier record reports 71 cases in 15 files passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#indexes, samples, centres, partitions, tessellates and orients closed contours across scales`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Compute n distances and store n+1 cumulative values. A scan per phase would recompute up to qn distances for q queries. No resampling is needed during construction. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: The point sequence is borrowed unchanged and the closing edge contributes to total length.
- Spatial queries: The prefix array supports later bisection. Building it needs no hierarchy.
- Coupling: Every prefix adds one chord length to the preceding sum. The last total sets the chart scale.
- Numerical decisions: Compare rectangle length and all partial sums with known side lengths, including a duplicated point and a scaled polygon. Track loss of a small edge after a long prefix.
- Approximation: The polygon itself supplies the length. A smooth source can have greater length than these chords.

The work comparison for `curve` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The chart owns its prefixes and borrows the supplied point array. Coordinates must stay stable while probing. Change one point, rebuild the prefixes and compare the restored chart with new preparation. Current evidence does not establish the full reuse and invalidation comparison for `curve`.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.exterior

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The seam is rotated to the first vertex farthest from the mean of 64 equal-length samples. This criterion can place a seam away from a duplicated interior slit.

Source and cases include [AutoMovieGeometryContourLoftCurves64.exterior](../../../src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts), [engineContourLoftCurves64](../../../src/internal/loft/engineContourLoftCurves64.ts), [exterior](../../../src/internal/loft/engineContourLoftCurves64/exterior.ts) and [AutoMovieGeometryContourLoftCurves64.test.ts, line 133](../../../src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#L133).

The earlier record reports 71 cases in 15 files passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#indexes, samples, centres, partitions, tessellates and orients closed contours across scales`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Build one chart, take one sample sweep and compare n vertex distances. Sorting all candidates would add comparisons without improving the first maximum. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Cyclic rotation preserves each edge and vertex reference. It creates no cut faces.
- Spatial queries: A linear maximum scan keeps the first tied vertex. Check the selected witness against every input distance.
- Coupling: Compute the centre before ranking candidate starts. The origin of the chart affects the sampled mean.
- Numerical decisions: Check a symmetric tie and a duplicated slit by recomputing the 64 samples independently. The sampled mean is a heuristic for seam selection. It does not certify an exterior point for arbitrary nonconvex input.
- Approximation: A fixed sample count gives no certified separation from a slit. Compare against direct seam inspection where an exterior guarantee is needed.

The work comparison for `exterior` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned order borrows the existing points. Change a vertex and compare the rotation, cyclic adjacency and original references before and after undo. Current evidence does not establish the full reuse and invalidation comparison for `exterior`.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.hasArea

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A point set has transverse extent when some third point lies off the line through the first distinct pair. The plane can be vertical or oblique.

Source and cases include [AutoMovieGeometryContourLoftCurves64.hasArea](../../../src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts), [engineContourLoftCurves64](../../../src/internal/loft/engineContourLoftCurves64.ts), [hasArea](../../../src/internal/loft/engineContourLoftCurves64/hasArea.ts) and [AutoMovieGeometryContourLoftCurves64.test.ts, line 34](../../../src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#L34).

The earlier record reports 71 cases in 15 files passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#keeps the area decision on the input grid when the cross product leaves range`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Find one distinct endpoint and test up to three coordinate projections for each point, stopping at a nonzero sign. Compare with enumerating every triple. Coincident points need no determinant. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: A nonzero projection certifies noncollinearity. The operation requires no triangle fan.
- Spatial queries: An ordered scan stops after the first independent direction. Candidate distances are immaterial.
- Coupling: Only a third point with a nonzero projected determinant relative to the chosen baseline is needed.
- Numerical decisions: Compare the XY, YZ and ZX signs with integer determinants at exact collinearity and one representable step away. Count adaptive exact calls separately from projection requests.
- Approximation: The boolean concerns affine dimension. It cannot establish nonzero signed area for a self-crossing ring.

The work comparison for `hasArea` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One baseline serves all candidate points. Move the first noncollinear point onto the line and restore it, checking the early-exit order and the fresh result. Current evidence does not establish the full reuse and invalidation comparison for `hasArea`.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.partition

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

One cubic restriction is split until the two inner controls lie within the tolerance of the finite chord. A nonconstant loop with coincident endpoints needs additional work.

Source and cases include [AutoMovieGeometryContourLoftCurves64.partition](../../../src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts), [engineContourLoftCurves64](../../../src/internal/loft/engineContourLoftCurves64.ts), [partition](../../../src/internal/loft/engineContourLoftCurves64/partition.ts) and [AutoMovieGeometryContourLoftCurves64.test.ts, line 94](../../../src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#L94).

The earlier record reports 71 cases in 15 files passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#compares chord distance before rounding the projected point`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For L accepted leaves a full binary tree visits 2L−1 nodes and splits L−1 times. Compare with uniform subdivision at the deepest level. Stop before exceeding the leaf count or depth limit. Count the requested construction separately from mesh emission and mass aggregation, neither of which this step requests.
- Shape construction: Each midpoint split creates two cubic restrictions. Constant leaves can qualify even with a collapsed chord.
- Spatial queries: Clamp the projected foot to the finite segment. Compare both endpoint cases and the interior foot with an exact independent distance.
- Coupling: Both child calls share the remaining leaf budget. Additional splits require an interior representable midpoint and available depth.
- Numerical decisions: A floating distance filter falls back to an integer squared segment-distance comparison near the threshold. Check the same 16/√160 displacement at zero and after translation by 2^54. Count exact calls and unresolved phases.
- Approximation: The distance to a convex segment is convex, so the four control distances bound the real cubic. Check the rounded subdivision error separately.

The work comparison for `partition` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The children inherit their nets, chart intervals and optional binary paths. Use the shared overflow-safe midpoint for a wide interval. Edit tolerance and restore it, comparing the ordered leaf partition and refusals. Current evidence does not establish the full reuse and invalidation comparison for `partition`.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.sample

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A closed arc-length chart supplies an ordered sequence of equally spaced points starting at an offset. Whole turns are removed before adding the sample steps.

Source and cases include [AutoMovieGeometryContourLoftCurves64.sample](../../../src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts), [engineContourLoftCurves64](../../../src/internal/loft/engineContourLoftCurves64.ts), [sample](../../../src/internal/loft/engineContourLoftCurves64/sample.ts) and [AutoMovieGeometryContourLoftCurves64.test.ts, line 122](../../../src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#L122).

The earlier record reports 71 cases in 15 files passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#rejects impossible sample sizes and phases before reading a contour`

`src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#bounds binary-search at, O(n+count) monotonic sample sweep, early-exit hasArea, adaptive partition/tessellate residuals and edit/undo parity`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Use one initial binary search and a monotone sweep that wraps at most once. The public bound is 3q+n+⌈log₂n⌉+4 prefix reads for q samples. Compare q separate searches. Zero samples require no chart reads. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: Generate q point triples directly on the ordered edges. No intermediate mesh is produced.
- Spatial queries: Bisection selects the first edge and subsequent queries advance through prefixes. Compare wrap and equal-prefix choices with independent searches.
- Coupling: All targets depend on one length and offset. The cursor shares only their ordering, so it must reset at wrap.
- Numerical decisions: Compare each point with direct edge traversal, including a negative offset and an offset whose ulp exceeds one step. Refuse invalid array lengths or nonfinite offsets before touching geometry.
- Approximation: Uniform sampling follows polygon length. It is not a bound on the original smooth contour’s length or shape.

The work comparison for `sample` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The running cursor belongs to one requested order. Vary count and offset without rebuilding the chart. After restoring the request compare all points with individual phase queries. Current evidence does not establish the full reuse and invalidation comparison for `sample`.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.tessellate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A closed C0 cubic contour becomes phase-tagged knots with retained source restrictions. Constant segments and collinear initial samples need separate treatment.

Source and cases include [AutoMovieGeometryContourLoftCurves64.tessellate](../../../src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts), [engineContourLoftCurves64](../../../src/internal/loft/engineContourLoftCurves64.ts), [tessellate](../../../src/internal/loft/engineContourLoftCurves64/tessellate.ts) and [AutoMovieGeometryContourLoftCurves64.test.ts, line 218](../../../src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#L218).

The earlier record reports 71 cases in 15 files passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#forwards exact leaf subdivision budget L vs L-1 and separates geometric zero-area hull from budget exhaustion (#8181)`

`src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#keeps a curved boundary within its chord budget without subdividing straight spans`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Each moving-leaf decision now reads the net once. A degenerate pass builds one start array against two in the earlier search. Compare adaptive leaf counts with a uniform mesh at the same measured chord error. Count the requested construction separately from mesh emission and mass aggregation, neither of which this step requests.
- Shape construction: Omit constant intervals when moving intervals remain. Restore transverse extent by splitting an implicated leaf when its control hull permits it.
- Spatial queries: Ordered restrictions supply the knot sequence. Contact or nearest-ring searches occur downstream.
- Coupling: Every span consumes the same contour leaf budget. Area repair must reserve room for both replacement halves.
- Numerical decisions: Compare the arch and straight edges with their generating cubics. Inspect the chord error, nonzero transverse extent, seam phase, malformed connection, depth limit and total leaf budget separately.
- Approximation: Check each child against the chord tolerance even after area repair. Retain depth, unresolved-phase and budget refusals.

The work comparison for `tessellate` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuse the child nets during refinement. Final compact leaves retain original control authority and ancestry. Count later rematerializations and compare restored phase order and point coordinates after a handle edit. Current evidence does not establish the full reuse and invalidation comparison for `tessellate`.

- satisfied: false
