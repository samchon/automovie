# src/geometry/surface/AutoMovieGeometryContourSlit64.ts#AutoMovieGeometryContourSlit64.join

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`join` forwards two point loops and an insertion callback to `src/internal/loft/engineContourSlit64.ts#join`, constructing open oriented loops along one closest continuous segment-to-segment slit. It owns shared contour-slit joining in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests joined oriented loops; the algorithm searches segment pairs along the two loops for the closest continuous slit and inserts source-authoritative points via callback.
- Shape construction: Slit endpoints/interpolated points are inserted into copied loops; original loop point objects are preserved and callback receives the source pair and parameter `t`.
- Spatial queries: Inapplicable; direct segment-pair slit search over the two loops rather than spatial tree pruning.
- Coupling: The closest pair, interpolation parameter and callback insertion are coupled so the returned loops share exact source endpoints; no welding by coordinate.
- Numerical decisions: Binary64 closest-segment parameter arithmetic in `engineContourSlit64.ts`.
- Approximation: The slit follows the closest segment-to-segment connection of the supplied polygonal loops; no curve fit beyond that construction.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; input loops are not mutated, returned arrays are fresh, callbacks own side effects.
- satisfied: true

# src/geometry/surface/AutoMovieGeometryContourSlit64.ts#AutoMovieGeometryContourSlit64.closest

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`closest` forwards a point and segment endpoints to `src/internal/loft/engineContourSlit64.ts#closest`, projecting onto a finite segment with zero-length segments remaining their endpoint. It owns shared closest-point-on-segment measurement in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one closest projection result (parameter/point/distance as declared by the result type); one segment projection.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; direct point-segment projection.
- Coupling: Segment endpoints, projection parameter clamping to `[0,1]` and distance evaluation are coupled; degenerate zero-length segment returns its endpoint.
- Numerical decisions: Binary64 point projection arithmetic in `engineContourSlit64.ts`.
- Approximation: Exact closest point on the finite segment in binary64; no approximation beyond rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true
