# src/geometry/curve/AutoMovieGeometryCurveGrid64.ts#AutoMovieGeometryCurveGrid64.tessellate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A common path partition and longitudinal station samples produce a gridded mesh with boundary jets. Unequal cubic partitions and a ruled strip need the same ordering across row seams.

Source and cases include [AutoMovieGeometryCurveGrid64.tessellate](../../../src/geometry/curve/AutoMovieGeometryCurveGrid64.ts), [engineCurveGrid64](../../../src/internal/curve/engineCurveGrid64.ts), [tessellate](../../../src/internal/curve/engineCurveGrid64/tessellate.ts) and [AutoMovieGeometryCurveWave28.test.ts, line 42](../../../src/geometry/curve/AutoMovieGeometryCurveWave28.test.ts#L42) and [span counts](../../../src/geometry/curve/AutoMovieGeometryCurveWave28.test.ts#L157).

The earlier record reports two grid cases passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryCurveWave28.test.ts#verifies CurveGrid64.tessellate and LocalHermiteField64.prepare across scales, axes and refusals`

`src/geometry/curve/AutoMovieGeometryCurveWave28.test.ts#verifies monotonic span grouping, ruled stencil skip, translation invariance, and edit/undo parity`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For U sorted samples over K intervals advance the span cursor at most K−1 times instead of U independent binary searches. Compare row evaluations and emitted faces with a direct lattice at identical resolution. An over-budget grid must refuse before allocation. The output needs face work and no mass aggregation.
- Shape construction: Compute row values on the shared lattice, omit unusable triangles and report unresolved normals. Count emitted faces against the admitted cell count.
- Spatial queries: Advance the common-span and source-sample cursors in increasing chart order. Compare ties at interior knots with independent searches.
- Coupling: Longitudinal PCHIP slopes share station spacings. Each remaining cell uses the resolved endpoint data.
- Numerical decisions: Check a planar strip and a bent path against direct evaluation. Compare zero-area omissions, unresolved normals and ordering as well as positions. Resolution from displacement and polygon length still needs a final distance control.
- Approximation: The resolution rule uses path control-polygon length and three times the station displacement. Check final edge lengths and preserve refusal when the vertex budget is insufficient.

The work comparison for `tessellate` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call shares the common partition, row polynomials and station slopes. Change one row from two spans to four, then restore it. Compare seam coordinates and normals with a new grid. Current evidence does not establish the full reuse and invalidation comparison for `tessellate`.

- satisfied: false

