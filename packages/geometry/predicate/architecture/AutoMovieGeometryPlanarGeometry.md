# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.outlineCentroid

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`outlineCentroid` forwards an outline to `src/internal/planar-outline/outlineCentroid.ts#outlineCentroid`, which calls `src/internal/planar-area/planarCentroid.ts#planarCentroid` on the supplied XY corners and returns the area-weighted centroid or vertex mean, with `NaN` for an empty outline. It owns one shared planar-centroid algorithm in Geometry, imports only `@automovie/interface` plus internal modules, and performs no animation, rig assembly, volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller needs only the centroid of the supplied ring; `planarCentroid` computes area moments and the `exactPlanarCentroid` fallback only, with zero volume, mass or inertia work.
- Shape construction: Inapplicable to a point-only centroid query; no faces or shapes are built, only cross products over `points.length` corners.
- Spatial queries: Inapplicable; the algorithm scans all corners without spatial indexing or pruning, which is required for the closed-ring moment sum.
- Coupling: Area and first moments are computed together in one pass because the centroid is their quotient; `exactPlanarCentroid` resolves the degenerate/overflow fallback from finite binary64 inputs.
- Numerical decisions: `planarCentroid` translates by the first corner, bounds the rounding error from `reach`, perimeter and sum magnitude, and falls back to exact dyadic `exactPlanarCentroid` when the sign/area is unresolved or coordinates are near the subnormal scale.
- Approximation: No approximation; exact dyadic fallback covers the unresolved band and returns corner-mean coordinates when the ring is flat.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The operation is stateless: every call builds its local accumulators in `planarCentroid`, and no cache or retained state exists between calls. Exact fallback is computed only when the fast path cannot certify the area (`src/internal/planar-area/planarCentroid.ts#planarCentroid`).
- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.outlineHull

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`outlineHull` forwards the opening profile to `src/internal/planar-outline/outlineHull.ts#outlineHull`, which encloses bulged edges with outward corners using `outwardArcCorner.ts` and exact dyadic `motionKeyFraction` arithmetic. The operation owns the shared opening-profile hull construction in Geometry, imports only `@automovie/interface` and internal helpers, and performs no volume, mass or inertia calculation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests only a conservative straight ring; work depends on the supplied outline and bulges, with zero volume, mass or inertia work.
- Shape construction: Every nonzero outward bulge adds at most two corner points per edge (`outlineHull.ts`), while zero or inward bulges keep the chord; `outwardArcCorner.ts` rounds corners outward and throws on overflow past finite binary64, matching the enclosing ring law.
- Spatial queries: Inapplicable; no spatial query structure is built, only a linear scan over the profile and its edges.
- Coupling: Winding orientation is computed once over all corners (`binary64SumProductsSign`) and coupled with each edge's bulge sign to decide outward expansion; this resolves the stated inputs without iterative solving.
- Numerical decisions: Exact dyadic `motionKeyFraction` coordinates and signs determine offset corners; `outwardArcCorner` compensates rounding against the outward normal and tangent projections and rejects infinite corners.
- Approximation: The returned straight ring intentionally bounds the arcs conservatively; JSDoc and implementation expand outward, so the conservative error is one-sided and no unsupported fallback is hidden.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; `outlineHull` allocates its own point fractions and hull array, with no cross-call cache or shared mutable preparation. The orientation and per-edge computations are each performed once per request.
- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.planarRounding

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`planarRounding` delegates to `src/internal/planar-outline/planarRounding.ts` over `src/internal/planar-area/planarRounding.ts#planarRounding`, which derives `nestedCoordinateRounding(reach)` from the largest absolute coordinate of the supplied points. It is the shared planar rounding owner in Geometry and calculates no volume, mass or inertia.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requires a single scalar rounding bound; the implementation scans coordinates only and performs no other property work.
- Shape construction: Inapplicable; no shape or face is constructed.
- Spatial queries: Inapplicable; a single linear scan obtains the maximum coordinate magnitude.
- Coupling: The bound is directly computed from the caller's coordinate frame through `nestedCoordinateRounding`, with no additional unknown requiring a solve.
- Numerical decisions: The bound scales with the largest coordinate magnitude, satisfying the stated frame-independent rounding rule of `src/internal/scalar-arithmetic/nestedCoordinateRounding.ts`.
- Approximation: The returned value is an outward coordinate-error bound rather than an approximation of geometry; no interpolation is involved.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless and allocation-free beyond the scan; no retained or global cache. Every call derives the bound from the current points, so edits cannot leave stale values.
- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.planarSide

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`planarSide` delegates to `src/internal/planar-outline/planarSide.ts#planarSide` and `planarSideOf.ts#planarSideOf`, classifying a point against a directed line relative to the optional coordinate rounding. It owns the shared planar orientation predicate within Geometry and does not compute volume, mass or inertia.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the sign class `-1`, `0`, `1` is requested; the path evaluates one predicate without shape or property work.
- Shape construction: Inapplicable; no shape is built.
- Spatial queries: Inapplicable; no search structure is used.
- Coupling: When the exact sign is requested (`rounding <= 0`) the code calls `orient2d`; for a positive rounding band it uses a fast cross-product bound and falls back to exact dyadic `finiteBinary64Grid` arithmetic only inside the uncertain band, coupling the decision to the certified tolerance.
- Numerical decisions: Degenerate lines are classified first; the fast path compares the cross product with the outward band plus an error term, and the dyadic fallback evaluates the exact determinant against `2 * grid rounding * coordinate length`.
- Approximation: No approximation; the uncertain band is resolved by exact grid arithmetic, and `planarSideOf` returns the exact sign for given coordinates when rounding is zero.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; the dyadic grid is built only when the fast decision is unresolved. No cache or prepared object is retained across calls.
- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.placeInRing

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`placeInRing` forwards to `src/internal/planar-outline/placeInRing.ts#placeInRing`, which walks the ring edges and applies `classifyRayEdge.ts` to determine inside (`1`), boundary (`0`) or outside (`-1`). It is the shared point-in-ring operation in Geometry and has no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one placement classification; the path reads all ring corners and classifies each edge with the supplied rounding.
- Shape construction: Inapplicable; no faces or meshes are built.
- Spatial queries: The ray-edge parity scan visits every ring edge; no spatial index is built because the single query does not justify one.
- Coupling: Each edge classification is coupled with the parity toggle and boundary early return (`classifyRayEdge.ts`), while the rounding band is passed consistently to box tests and `planarSideOf`.
- Numerical decisions: Boundary hits are returned before parity changes; edge straddling and side signs use outward `beyondPlanarPad` comparisons and exact/dyadic `planarSideOf` for near-degenerate cases.
- Approximation: No approximation; the optional rounding widens only the ring consistently with the documented error interpretation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; `from`/`to` coordinates are cached only in local variables during the single pass and no retained state exists across requests.
- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.pointOnSegment

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`pointOnSegment` delegates to `src/internal/planar-outline/pointOnSegment.ts#pointOnSegment`, combining bounding-box pad tests with `planarSideOf`. It owns the shared closed-segment membership query in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only a Boolean membership result is requested; the path performs bounding-box checks and one side classification.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; one segment test uses constant work without a spatial index.
- Coupling: Bounding-box rejection precedes the orientation predicate so only candidates on both coordinate intervals are coupled to `planarSideOf`.
- Numerical decisions: `beyondPlanarPad` counts endpoints up to twice the supplied rounding, and `planarSideOf` certifies the collinearity band with the exact dyadic fallback.
- Approximation: No approximation; the rounding parameter is the caller-supplied coordinate error and is applied consistently to bounds and side.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no caching or preparation. Each call recomputes from the supplied segment and point.
- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.polygonBounds

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`polygonBounds` forwards to `src/internal/planar-outline/polygonBounds.ts#polygonBounds`, computing componentwise min/max with infinite extrema for an empty ring. It owns the shared planar bounds operation in Geometry and performs no volume, mass or inertia calculation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests only the two corner bounds; one linear scan over the supplied points is performed.
- Shape construction: Inapplicable; no faces or shape primitives are built.
- Spatial queries: Inapplicable; direct min/max scan, no spatial structure.
- Coupling: Each coordinate bound is computed independently from the same scan, with no unknowns or solves.
- Numerical decisions: Only binary64 comparisons are used; empty rings retain `Infinity`/`-Infinity` sentinels as documented.
- Approximation: Exact min/max of the supplied binary64 coordinates; no approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; allocates only its result object per call and retains no cache or invalidation state.
- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.polygonInside

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`polygonInside` forwards inner and outer rings to `src/internal/planar-outline/polygonInside.ts#polygonInside`, which bounds-box rejects, builds a vertical-interval search tree over outer edges, tests vertices and then refines boundary-contact intervals with `contactMidpoint.ts`. It owns shared simple-ring containment in Geometry, imports only `@automovie/interface` and internal helpers, and computes no volume, mass or inertia.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller needs one containment Boolean; trivial, empty and bounding-box-rejected cases return before building the interval tree, as seen in `polygonInside.ts`.
- Shape construction: Inapplicable to containment of existing rings; edges are read from `outer` without constructing new shapes, and `contactMidpoint.ts` creates only the midpoints needed for boundary intervals.
- Spatial queries: A vertical-interval index is built once per call (`indexEdges`) and visited with `highest` pruning; point and segment-box queries reuse that tree (`visit`), reducing comparisons from quadratic to subquadratic as documented in the implementation.
- Coupling: Containment couples vertex placement, edge-crossing detection and boundary-contact subdivision so an edge exiting a concave notch is caught even when all vertices are inside; `ringPairRounding` derives the rounding from both rings' bounds.
- Numerical decisions: `beyondPlanarPad`, `planarSideOf`, `segmentsMeet` and `placeInRing` provide exact/dyadic boundary decisions, and `contactMidpoint` uses exact dyadic fractions before rounding to avoid overflow or lost parameters.
- Approximation: No approximation; boundary contacts are split at exact contact coordinates and midpoint checks either resolve or reject, with no tolerance beyond the documented coordinate rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; the interval tree, edges and `highest` array are local to `polygonInside` and discarded. `contactMidpoint` is computed only for intervals required by the current edges; no global or hidden cache is retained.
- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.polygonIsSimple

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`polygonIsSimple` delegates to `src/internal/planar-outline/polygonIsSimple.ts#polygonIsSimple`, using `findMeetingSides.ts`, `neighbouringRingEdges.ts` and `planarRounding.ts`. It owns shared ring simplicity testing in Geometry and performs no volume, mass or inertia calculations.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only simplicity is requested; rings with fewer than four corners return true immediately.
- Shape construction: Inapplicable; only side pairs are examined, with no shape construction.
- Spatial queries: `findMeetingSides.ts` sorts sides by minimum x and sweeps with a `slack = 3 * rounding` early break, testing only overlap candidates instead of all non-adjacent pairs.
- Coupling: Adjacent-edge exclusion is delegated to `neighbouringRingEdges.ts`, and each candidate pair is tested with `segmentsMeet`; the single ring rounding derived by `planarRounding` couples all pair decisions.
- Numerical decisions: `segmentsMeet` separates crossing from touching using exact/dyadic orientation and boundary pads (`beyondPlanarPad`, `planarSideOf`).
- Approximation: No approximation; the ring's rounding bound is derived from its coordinate extent and applied uniformly to vertex/edge contact.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; the sorted boxes are built locally and no cross-call cache exists. `findMeetingSides` stops at the first qualifying pair in `"any"` order for simplicity.
- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.polygonShortestEdge

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`polygonShortestEdge` delegates to `src/internal/planar-outline/polygonShortestEdge.ts#polygonShortestEdge`, scanning every edge including the closing edge. It owns the shared shortest-edge measurement in Geometry and has no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the minimum edge length is required; one pass over edges performs the measurement.
- Shape construction: Inapplicable; no shape is constructed.
- Spatial queries: Inapplicable; all edges must be measured, so no pruning is possible.
- Coupling: The closing edge is coupled with the first corner by reusing the initial coordinates after the loop.
- Numerical decisions: Zero-span edges return `0` immediately; interior spans compare squared lengths, while extreme spans use `hypotBinary64` to avoid overflow/underflow, using `LEAST`/`MOST` power-of-two thresholds.
- Approximation: Exact for ordinary spans because square root preserves order; extreme spans use scale-safe hypot rather than squaring; no unsupported approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; local variables hold previous/current coordinates for the single pass only, with no cache or retained state.
- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.polygonsOverlap

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`polygonsOverlap` forwards to `src/internal/planar-outline/polygonsOverlap.ts#polygonsOverlap` and `ringsMeet.ts` with the closed-region flag. It owns shared simple-ring overlap in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller needs one overlap Boolean; the operation tests crossings, contact and containment through `ringsMeet`.
- Shape construction: Inapplicable; existing rings are read without building shapes.
- Spatial queries: `ringsMeet` uses bounding and edge-meeting checks to detect shared points; work is limited to candidate edges rather than all face primitives.
- Coupling: The operation couples edge intersection with vertex containment so overlapping regions are detected even when no edges cross; `ringPairRounding` derives the bound from both rings.
- Numerical decisions: `segmentsMeet`, `beyondPlanarPad` and `placeInRing` supply certified sign and boundary decisions consistent with the pair rounding.
- Approximation: No approximation; touching and containment count for the closed regions, and rounding is limited to the coordinate error bound.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; no prepared structure or cache is retained between requests.
- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.segmentsMeet

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`segmentsMeet` forwards to `src/internal/planar-outline/segmentsMeet.ts#segmentsMeet`, classifying two closed segments as `cross`, `touch` or `null` with optional coordinate rounding. It owns the shared segment-meeting predicate in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests only the meeting category; the path performs coordinate rejection and four side predicates per pair.
- Shape construction: Inapplicable; no shape is built.
- Spatial queries: Inapplicable; a fixed constant number of segment tests is performed.
- Coupling: Bounding intervals reject disjoint pairs early; endpoint membership (`within`) is coupled with `planarSideOf` side signs to distinguish touch from cross; an exact fallback resolves the band case.
- Numerical decisions: Degenerate endpoints are handled through bounding checks; exact/dyadic `planarSideOf` signs determine crossing, and boundary bands use `beyondPlanarPad` with the supplied rounding.
- Approximation: No approximation; when the rounded signs are zero in the band, exact unrounded `planarSideOf` signs decide whether an exact crossing exists.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; each call extracts local coordinates and computes side signs without retained state or cache.
- satisfied: true
