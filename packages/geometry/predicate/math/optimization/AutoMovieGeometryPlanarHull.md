# src/math/optimization/AutoMovieGeometryPlanarHull.ts#AutoMovieGeometryPlanarHull.prepareVertices

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns deterministic 2D counter-clockwise convex hull extraction over arbitrary record or tuple coordinate keys in `src/internal/convex-hull/planarHull/prepareVertices.ts`, serving support footprints, balance polygons, loft contours, and bounding hulls across packages without caller-specific rules. Earlier checks passed on unrelated XY/XZ records and tuples, reversed/sorted rings, star polygons, point clouds, and reference-identity controls in `src/math/optimization/AutoMovieGeometryPlanarHull.test.ts` (92/92 earlier Route cases passed across 18 files).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `prepareVertices.ts`; preserves input records by reference identity and uses `O(N)` fast paths for `N >= 16` (already sorted, strictly convex cyclic CCW/CW ring, star-shaped simple polygon via Melkman deque, and Akl-Toussaint 8-extreme octagon interior filter) before falling back to sorting and Andrew's monotone chain (`prepareSortedPlanarHull`).
- Shape construction: Reviewed and applied; preserves exact convex hull vertices without closing duplicate and strips collinear interior edge points on straight runs.
- Spatial queries: Reviewed and applied; `N = 128, 256` coordinate-read work bounds in `AutoMovieGeometryPlanarHull.test.ts` verify convex rings `<= 2N`, star polygons and clouds `<= 6N`, and sorted inputs `<= 20N`, whereas shuffled general inputs exceed `20N`.
- Coupling: Reviewed and applied as direct geometric hull construction with certified tier fallback to monotone chain.
- Numerical decisions: Reviewed and applied in `prepareVertices.ts` and `prepareSortedPlanarHull.ts`; adaptive exact `orient2d` gates convexity, star winding, Melkman deque pop/skip/close, and Andrew's monotone chain, and Akl-Toussaint retains uncertain, overflowing, or underflowing candidates, previously verified on determinant-one controls at `N = 16, 32` across scales `2^-600..2^600`.
- Approximation: Reviewed and inapplicable; exact convex hull boundary.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across preparation and query calls; prepares `prepareSortedPlanarHull(x, y)` once per coordinate-key pair and reuses the returned reader across multiple point sets without rebuilding (`AutoMovieGeometryPlanarHull.test.ts`). Builds no spatial, loft, winding, or skin index, and firsthand source audit of `prepareVertices.ts` and `prepareSortedPlanarHull.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/optimization/AutoMovieGeometryPlanarHull.ts#AutoMovieGeometryPlanarHull.preparePerimeter

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns measuring the closed convex-hull perimeter of unordered planar points in `src/internal/convex-hull/planarHull/preparePerimeter.ts` for arbitrary record or tuple keys without caller-specific rules. Earlier checks passed on rectangles, triangles, collinear segments (2x length), tuples, and empty/single inputs across scales `1e-3..1e3` in `src/math/optimization/AutoMovieGeometryPlanarHull.test.ts` (92/92 earlier Route cases passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied; composes `prepareVertices(x, y)` and `prepareBoundaryLength(x, y)` to compute only the scalar perimeter without computing area or centroids.
- Shape construction: Reviewed and applied; delegates hull extraction to `prepareVertices`, inheriting its verified `O(N)` fast paths and exact orientation fallback.
- Spatial queries: Reviewed and applied; inherits `prepareVertices` filtering and coordinate-read work bounds (`AutoMovieGeometryPlanarHull.test.ts`).
- Coupling: Reviewed and applied as direct composition `length(vertices(points))`.
- Numerical decisions: Reviewed and applied; inherits adaptive exact `orient2d` from `prepareVertices` and `hypotBinary64` plus Neumaier compensated edge summation from `prepareBoundaryLength`.
- Approximation: Reviewed and inapplicable; exact binary64 perimeter of the convex hull.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across calls; prepares `prepareVertices(x, y)` and `prepareBoundaryLength(x, y)` once per coordinate-key pair and reuses both closures across point sets without rebuilding (`AutoMovieGeometryPlanarHull.test.ts`). Builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/optimization/AutoMovieGeometryPlanarHull.ts#AutoMovieGeometryPlanarHull.prepareBoundaryLength

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns measuring the closed perimeter of an already-ordered planar vertex boundary in `src/internal/convex-hull/planarHull/prepareBoundaryLength.ts` so callers holding an ordered hull or outline skip hull construction without caller-specific rules. Earlier checks passed on ordered hulls, tuples, `< 2` vertex zero length, and scale sweeps in `src/math/optimization/AutoMovieGeometryPlanarHull.test.ts` (92/92 earlier Route cases passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `prepareBoundaryLength.ts`; returns `0` for `points.length < 2` and sums edge lengths in one zero-allocation pass without sorting or hull computation.
- Shape construction: Reviewed and inapplicable; scalar boundary metric.
- Spatial queries: Reviewed and inapplicable; linear traversal of ordered vertices.
- Coupling: Reviewed and applied in closed form via `hypotBinary64(b[x] - a[x], b[y] - a[y])`.
- Numerical decisions: Reviewed and applied in `prepareBoundaryLength.ts`; uses Neumaier compensated summation (`sum + residual`) alongside `hypotBinary64` and returns `Infinity` when an edge difference or running sum already exceeds `Number.MAX_VALUE` (since any overflowing coordinate difference implies true perimeter `> Number.MAX_VALUE`), previously verified on the 16-short-edges control against `2^53` perimeter (`AutoMovieGeometryPlanarHull.test.ts`).
- Approximation: Reviewed and inapplicable; exact sum of Euclidean edge lengths in binary64.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free reader prepared once per coordinate-key pair `(x, y)` and reused across ordered boundaries without rebuilding (`AutoMovieGeometryPlanarHull.test.ts`). Builds no spatial, loft, winding, or skin index, and firsthand source audit of `prepareBoundaryLength.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true
