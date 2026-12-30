# src/geometry/surface/AutoMovieGeometryContourSlit64.ts#AutoMovieGeometryContourSlit64.join

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryContourSlit64.join](../../../src/geometry/surface/AutoMovieGeometryContourSlit64.ts), through [join.ts](../../../src/internal/loft/engineContourSlit64/join.ts), opens two oriented loops at their closest segment pair and reports new interior points to the insertion callback in walk order.

[AutoMovieGeometryContourSlit64.test.ts](../../../src/geometry/surface/AutoMovieGeometryContourSlit64.test.ts) covers continuous interior witnesses, ties and extreme coordinate scales. Compare output identity and callback order with all segment pairs.

The current changes remain unverified. Independent controls and affected consumer suites remain unverified for this page.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryContourSlit64.test.ts#retains both interior slit feet when squared lengths overflow or vanish` and `src/geometry/surface/AutoMovieGeometryContourSlit64.test.ts#projects points onto segments and opens oriented loops along their closest slit across scales`. `src/geometry/surface/AutoMovieGeometryContourSlit64.test.ts#bounds slit candidate reads for ${n} separated edges and restores tie order` sets a 512n read limit at 32 and 64 edges.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Empty loops stop immediately. With m and n edges there are at most 2mn endpoint projections instead of 4mn. Only the winning pair can invoke insertion callbacks. No mass is needed.
- Shape construction: Preserve the traversal direction and repeat each slit end to close its walk. Existing vertices require no insertion. Check edge provenance for both inserted points.
- Spatial queries: For each coordinate, the negated upper sum bounds a box gap from below. Reject only a gap above the upward square root of the winning rational square. Compare surviving pairs with the full mn scan. A strict improvement keeps first ties and an exact zero ends the search.
- Coupling: The first incident edge owns each endpoint projection. Rejecting that edge by its box also excludes the endpoint. A positive Gram determinant permits an additional interior pair when both exact shares lie strictly between zero and one.
- Numerical decisions: [exactSlitInterior](../../../src/internal/loft/engineContourSlit64/exactSlitInterior.ts) uses integer dot products on one grid for both walks. Cross multiplication compares unrounded squared separations. Check collinear overlaps, near-parallel edges and true ties against exhaustive rational projection.
- Approximation: On a span from minus 1e160 to plus 1e160 the share of a point one unit past the midpoint can round to half. [slitCoordinate](../../../src/internal/loft/engineContourSlit64/slitCoordinate.ts) rounds the weighted coordinate separately from the callback fraction. Compare both and the winning edge identities with the original segment equations.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Snapshot 3(m + n) coordinates once, build n boxes for the second loop and reuse a single first-loop box. No callback is made for a rejected pair. Edit and restore a loop vertex and compare the full walk, first tie and insertion history with fresh inputs.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryContourSlit64.ts#AutoMovieGeometryContourSlit64.closest

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryContourSlit64.closest](../../../src/geometry/surface/AutoMovieGeometryContourSlit64.ts), through [closest.ts](../../../src/internal/loft/engineContourSlit64/closest.ts), projects an explicit point onto a finite segment, returning the clamped fraction, witness and distance. Collapsed segments use their first endpoint.

[AutoMovieGeometryContourSlit64.test.ts](../../../src/geometry/surface/AutoMovieGeometryContourSlit64.test.ts) covers extreme spans, endpoints and interior projections. Compare the witness and fraction independently of the shared join helper.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryContourSlit64.test.ts#projects an interior slit foot across extreme binary64 scales` and `src/geometry/surface/AutoMovieGeometryContourSlit64.test.ts#projects points onto segments and opens oriented loops along their closest slit across scales`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One dot ratio and one distance replace sampled search. No joined walk, faces or mass are constructed.
- Shape construction: [slitCoordinate](../../../src/internal/loft/engineContourSlit64/slitCoordinate.ts) evaluates each weighted coordinate with the exact share before rounding to the public point.
- Spatial queries: One segment needs no hierarchy. Check membership and perpendicularity in the interior and the appropriate one-sided inequality at either endpoint.
- Coupling: The same scalar share drives all coordinates. The distance comes from the residual at the exact share, so rounding a large witness coordinate does not perturb a small distance.
- Numerical decisions: [slitShare](../../../src/internal/loft/engineContourSlit64/slitShare.ts) clamps the integer dot numerator against zero and the squared edge length. The square root operates directly on a rational squared residual. Check zero length and signed near-end cases with independent dot products.
- Approximation: Compare the projected point with the original line law and bound the distance separately. An accurate fraction alone cannot establish witness accuracy on a long segment.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One local grid contains the nine input coordinates and the unit scale. Three accumulated dot products serve the fraction, point and residual. The integer cost per call remains unmeasured. Reverse and restore the segment to compare both clamped outcomes with new calls.

- satisfied: false
