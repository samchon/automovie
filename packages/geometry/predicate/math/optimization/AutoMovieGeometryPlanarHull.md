# src/math/optimization/AutoMovieGeometryPlanarHull.ts#AutoMovieGeometryPlanarHull.prepareVertices

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareVertices` forwards coordinate keys to `src/internal/convex-hull/planarHull/prepareVertices.ts#prepareVertices`, returning a boundary-walk reader in deterministic sorted order with original records/fields retained. It owns shared planar convex-envelope construction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests the ordered boundary walk without a closing copy; sorting uses first then second coordinate key.
- Shape construction: The counter-clockwise hull walk keeps straight-run endpoints and original point records; callers admit duplicates/tolerances.
- Spatial queries: Inapplicable; hull envelope construction rather than spatial query pruning.
- Coupling: Sorting order and turn orientation are coupled with original record identity so the hull is deterministic and preserves all fields.
- Numerical decisions: Finite coordinate checks; orientation comparisons in `planarHull/prepareVertices.ts`.
- Approximation: Exact convex-envelope walk of the projected finite points under the implemented orientation rule; no hidden simplification beyond collinear endpoint retention.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The coordinate-key selector closure is returned and reused across point lists; each call computes fresh boundary without retaining per-input cache.
- satisfied: true

# src/math/optimization/AutoMovieGeometryPlanarHull.ts#AutoMovieGeometryPlanarHull.preparePerimeter

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`preparePerimeter` forwards coordinate keys to `src/internal/convex-hull/planarHull/preparePerimeter.ts#preparePerimeter`, returning a reader of the convex-envelope perimeter in input units. It owns shared planar hull perimeter measurement in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one perimeter scalar; hull construction then one closed-edge sum.
- Shape construction: Uses the convex envelope walk of projected points, with segments contributing twice their length; empty/single-point input gives zero.
- Spatial queries: Inapplicable; hull construction only.
- Coupling: Hull vertex order and closed-edge length summation are coupled through the selected convex walk.
- Numerical decisions: Binary64 lengths/sums in `preparePerimeter.ts`.
- Approximation: Exact perimeter of the constructed polygonal convex envelope; no approximation beyond binary64.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The closure reuses the coordinate-key selector across calls; each perimeter computation is fresh with no retained cache.
- satisfied: true

# src/math/optimization/AutoMovieGeometryPlanarHull.ts#AutoMovieGeometryPlanarHull.prepareBoundaryLength

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareBoundaryLength` forwards coordinate keys to `src/internal/convex-hull/planarHull/prepareBoundaryLength.ts#prepareBoundaryLength`, returning a reader of closed boundary length for ordered finite vertices. It owns shared selected-boundary length measurement in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One boundary length is requested; one pass over consecutive edges including the closing edge.
- Shape construction: Inapplicable; measures the given ordered boundary, does not construct a hull.
- Spatial queries: Inapplicable; direct edge summation.
- Coupling: Consecutive vertices, closing edge and single/empty cases are coupled; empty or one vertex returns zero.
- Numerical decisions: Binary64 edge lengths/sum in `prepareBoundaryLength.ts`.
- Approximation: Exact closed boundary length of the supplied vertices; no approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The closure reuses the coordinate selectors across calls; each boundary length is computed freshly, no cache.
- satisfied: true
