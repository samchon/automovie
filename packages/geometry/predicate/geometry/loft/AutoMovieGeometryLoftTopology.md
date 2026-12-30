# src/geometry/loft/AutoMovieGeometryLoftTopology.ts#AutoMovieGeometryLoftTopology.zipper

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Two cyclic rings with distinct phase counts need a connected lateral strip. At an equal next phase advance the lower ring first.

Source and cases include [AutoMovieGeometryLoftTopology.zipper](../../../src/geometry/loft/AutoMovieGeometryLoftTopology.ts), [engineLoftTopology](../../../src/internal/loft/engineLoftTopology.ts), [zipper](../../../src/internal/loft/engineLoftTopology/zipper.ts) and [AutoMovieGeometryLoftTopology.test.ts, line 15](../../../src/geometry/loft/AutoMovieGeometryLoftTopology.test.ts#L15).

The earlier record reports 57 cases passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/loft/AutoMovieGeometryLoftTopology.test.ts#zips unequal rings across the seam and advances the lower ring on a tie`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For positive m and n consume m+n advances and append 3(m+n) indices. Compare with sorting all phases together or resampling to a common multiple. An empty side emits no strip. The output needs face work and no mass aggregation.
- Shape construction: Every advance emits one oriented triangle using original ring indices. The final advances close both rings.
- Spatial queries: The ascending cursors order phases across the seam. They never compare positions in space.
- Coupling: The two next phases determine which side advances. Ties are resolved by the lower side.
- Numerical decisions: Compare rotations, wrap order and exact phase ties with a stable merge. Check each boundary edge once and interior edges twice. Connectivity alone cannot exclude zero-area faces without coordinates.
- Approximation: The index strip preserves the declared cyclic order. Geometric fidelity depends on the supplied ring samples.

The work comparison for `zipper` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Two ascending cursors are local to this append. Change the upper seam, then restore it. Compare appended triples and require the original index prefix to remain untouched. Current evidence does not establish the full reuse and invalidation comparison for `zipper`.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftTopology.ts#AutoMovieGeometryLoftTopology.cap

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The apex fan closes an indexed ring. The top and bottom orders exchange the two ring vertices on every face.

Source and cases include [AutoMovieGeometryLoftTopology.cap](../../../src/geometry/loft/AutoMovieGeometryLoftTopology.ts), [engineLoftTopology](../../../src/internal/loft/engineLoftTopology.ts), [cap](../../../src/internal/loft/engineLoftTopology/cap.ts) and [AutoMovieGeometryLoftTopology.test.ts, line 34](../../../src/geometry/loft/AutoMovieGeometryLoftTopology.test.ts#L34).

The earlier engine suite passed. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/loft/AutoMovieGeometryLoftTopology.test.ts#appends bottom and top cap fans with opposite winding`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For n edges append n triangles using one existing apex and no new vertex. An empty ring performs no writes. A temporary face array would duplicate all 3n output indices. The output needs face work and no mass aggregation.
- Shape construction: The final edge wraps to the first vertex. Swapping the two ring indices reverses each face.
- Spatial queries: Direct cyclic indexing visits every edge once without proximity tests.
- Coupling: The apex and top flag apply uniformly to all edge pairs.
- Numerical decisions: Compare all directed triples for a triangle and a quadrilateral. Reverse the side selection and check signed normals on an independently oriented planar ring.
- Approximation: The fan defines connectivity only. An unsuitable apex can still create degenerate or inverted geometric faces.

The work comparison for `cap` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The caller owns the index buffer. Change only the apex and restore it in a new append, comparing the ring traversal and preserving the previous prefix. Current evidence does not establish the full reuse and invalidation comparison for `cap`.

- satisfied: false
