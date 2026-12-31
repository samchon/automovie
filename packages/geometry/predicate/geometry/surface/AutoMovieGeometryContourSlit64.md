# src/geometry/surface/AutoMovieGeometryContourSlit64.ts#AutoMovieGeometryContourSlit64.join

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryContourSlit64.join](../../../src/geometry/surface/AutoMovieGeometryContourSlit64.ts), through [join.ts](../../../src/internal/loft/engineContourSlit64/join.ts), opens two oriented loops at their closest pair of edges and returns one walk. A new point inside an edge is reported to the callback with its edge and share, first for the first loop.

[planContourWalks64](../../../src/internal/curve/engineCurve/planContourWalks64.ts) joins the holes of a planar contour with it. The operation reads only the coordinates of both loops and has no threshold of its own.

`src/geometry/surface/AutoMovieGeometryContourSlit64.test.ts#projects points onto segments and opens oriented loops along their closest slit across scales` and `src/internal/loft/engineContourSlit64/join.test.ts#inserts the foot of the slit inside an edge and reports it once` check walks and reports.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: An empty loop returns at once. Each vertex is projected with its first edge only, so m and n edges need at most 2mn projections instead of 4mn. Only the winning pair writes points and calls back. No face or mass is made.
- Shape construction: The walk keeps both directions and repeats each slit end to close it. An end at a vertex reuses that vertex, so nothing is inserted there. The walk copies its loop before a new point is reported, so an owner that then adds the point, and others beside it, to the same loop changes no walk. The point itself is shared, and a place that the owner gives it holds in both. `src/internal/loft/engineContourSlit64/join.test.ts#passes each point once when the report adds points to the loop itself` states this for both windings and either loop, and `src/internal/loft/engineContourSlit64/join.test.ts#keeps a point that the report moves, on both loops` for a moved point.
- Spatial queries: The edges of the second loop lie in a tree of boxes over halved runs of the walk, with 2n - 1 boxes. A run is skipped only where the gap between boxes on one axis exceeds the best distance. The gap is rounded down and the distance up, so no pair that could win or tie is skipped. The left half is visited first and a pair replaces the best one only when it is strictly closer, so the first of equal pairs in walk order wins as in a full scan. An edge visits at most 2n - 1 boxes. Where one short run lies near it, it visits a small multiple of log n. The search ends at distance zero.
- Coupling: Skipping an edge also skips its end points, which lie in its box. The inner points of two edges are solved together and only when both shares lie strictly between zero and one.
- Numerical decisions: All coordinates of both loops become integers on one grid. [exactSlitInterior](../../../src/internal/loft/engineContourSlit64/exactSlitInterior.ts) and [slitShare](../../../src/internal/loft/engineContourSlit64/slitShare.ts) work on their dot products, and squared distances are compared by cross multiplication. Parallel edges, overlaps and ties are therefore decided without rounding.
- Approximation: Only published numbers are rounded, once each. [slitCoordinate](../../../src/internal/loft/engineContourSlit64/slitCoordinate.ts) rounds a coordinate from the exact share, so the rounded share in the report does not enter the point.

`src/geometry/surface/AutoMovieGeometryContourSlit64.test.ts#retains both interior slit feet when squared lengths overflow or vanish` checks extreme sizes. `src/geometry/surface/AutoMovieGeometryContourSlit64.test.ts#bounds slit candidate reads for ${n} separated edges and restores tie order` limits coordinate reads at 32 and 64 edges. `src/internal/loft/engineContourSlit64/join.test.ts#finds the closest pair wherever it stands in a long walk` puts the closest point into each of 64 places in turn. `src/internal/loft/engineContourSlit64/join.test.ts#keeps the first of equally close pairs, by the first walk and then by the second` has three equal pairs and reads the second walk both ways. No case counts visited boxes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A call reads 3(m + n) coordinates once and builds one tree for the second loop, which all edges of the first loop share. Nothing outlives the call and no input is written, so a restored loop repeats the same steps.

`src/geometry/surface/AutoMovieGeometryContourSlit64.test.ts#bounds slit candidate reads for ${n} separated edges and restores tie order` also compares the walk after an edit and its undo.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryContourSlit64.ts#AutoMovieGeometryContourSlit64.closest

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryContourSlit64.closest](../../../src/geometry/surface/AutoMovieGeometryContourSlit64.ts), through [closest.ts](../../../src/internal/loft/engineContourSlit64/closest.ts), projects a point onto a segment and returns the share, the place and the distance. A segment without length gives its first end.

[refineContourInteractions64](../../../src/internal/curve/engineCurve/refineContourInteractions64.ts) measures contour points against chords with it. The operation depends on its three points alone.

`src/internal/loft/engineContourSlit64/closest.test.ts#projects a point to the interior of a segment`, `src/internal/loft/engineContourSlit64/closest.test.ts#clamps a projection beyond either end to that endpoint` and `src/internal/loft/engineContourSlit64/closest.test.ts#keeps a zero-length segment's endpoint` check the three outcomes. None of the cited tests has run on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Three dot products give the share, the place and the distance. No walk, face or mass is made.
- Shape construction: The place is the point of the segment at the exact share. [slitCoordinate](../../../src/internal/loft/engineContourSlit64/slitCoordinate.ts) rounds each coordinate once.
- Spatial queries: One segment needs no index. The clamped quotient is its unique nearest place.
- Coupling: One share drives all coordinates. The distance comes from the exact share and not from the rounded place, so a small distance survives beside large coordinates.
- Numerical decisions: [slitShare](../../../src/internal/loft/engineContourSlit64/slitShare.ts) compares the integer dot product with zero and the squared length, so both clamps are exact.
- Approximation: Nothing is sampled or fitted. The square root is taken from the exact squared distance and rounded once.

`src/geometry/surface/AutoMovieGeometryContourSlit64.test.ts#projects an interior slit foot across extreme binary64 scales` checks place and share on very long and very short segments. An independent review and the package suite are still outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A call converts its nine coordinates once and uses the same three dot products for all results. Six numbers per segment are too few to keep an index for, and nothing is retained. The result depends on the arguments alone, so an edit and its undo need no invalidation.

- satisfied: true
