# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.curve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`curve` forwards closed polygon points to `src/internal/loft/engineContourLoftCurves64/curve.ts#curve`, building the cyclic arclength chart without rescaling physical coordinates. It owns shared contour-curve arclength construction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one cyclic arclength chart; one pass over edges accumulates lengths.
- Shape construction: Inapplicable; no new geometry, only the arclength chart over the supplied polygon.
- Spatial queries: Inapplicable; direct edge-length accumulation.
- Coupling: Edge lengths, cumulative perimeter and closure back to phase 0 are coupled so phases map periodically; perimeter overflow past binary64 raises `RangeError`.
- Numerical decisions: Binary64 edge lengths/prefix sums in `engineContourLoftCurves64/curve.ts`.
- Approximation: No approximation; arc length is measured from the supplied polygon edges.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; returns a new curve chart per call with no hidden cache.
- satisfied: true

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`at` forwards a prepared curve and periodic phase to `src/internal/loft/engineContourLoftCurves64/at.ts#at`, evaluating position on the closed polygon. It owns shared contour-curve phase lookup in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One position triple at a phase is requested; binary search/segment lookup plus linear interpolation on the edge.
- Shape construction: Inapplicable; no shape is built.
- Spatial queries: Inapplicable; one phase-to-edge lookup on the prepared chart.
- Coupling: Phase normalization and edge interpolation are coupled through the cyclic chart so seam transitions are continuous; no rebuild occurs.
- Numerical decisions: Binary64 phase wrap/interpolation in `engineContourLoftCurves64/at.ts`.
- Approximation: Evaluation follows the polygon's piecewise-linear arclength law exactly; no curve fit is added.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Reuses the prepared curve chart without rebuilding; stateless read with no hidden cache.
- satisfied: true

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.sample

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`sample` forwards a curve, count and offset to `src/internal/loft/engineContourLoftCurves64/sample.ts#sample`, sampling equal physical arclengths. It owns shared arclength sampling in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: `count` positions at equal arclength offset are requested; each sample performs one chart lookup.
- Shape construction: Inapplicable; positions are sampled from the existing polygon curve.
- Spatial queries: Inapplicable; sequential phase lookup over the prepared chart.
- Coupling: Count, offset and curve perimeter are coupled so sample spacing uses physical arclength; invalid count/offset throws.
- Numerical decisions: Binary64 arclength sampling; count must be an array length and offset finite.
- Approximation: Samples lie on the supplied polygon's piecewise-linear arclength chart; no additional curve approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Reuses the supplied curve chart; output array is fresh per call, no global cache.
- satisfied: true

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.centroid

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`centroid` forwards sample points to `src/internal/loft/engineContourLoftCurves64/centroid.ts#centroid`, returning their arithmetic center. It owns shared sample centroid computation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One centroid triple is requested; one pass over samples.
- Shape construction: Inapplicable; arithmetic center only.
- Spatial queries: Inapplicable; direct sum.
- Coupling: Coordinate means are coupled through a shared summation/extent-aware formula within coordinate rounding; empty samples throw `RangeError`.
- Numerical decisions: Binary64 arithmetic within the documented rounding of largest coordinate in `engineContourLoftCurves64/centroid.ts`.
- Approximation: Arithmetic center within rounding; no geometric fit.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.controls

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`controls` forwards a source leaf to `src/internal/loft/engineContourLoftCurves64/controls.ts#controls`, materializing controls through the leaf's original De Casteljau half path without mutating the leaf. It owns shared leaf-control expansion in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests the dense control array of one leaf; compact leaves rebuild their net each call as documented.
- Shape construction: Controls are recovered through the original De Casteljau half subdivision path, preserving the source restriction law; no sampling/fit replaces the curve.
- Spatial queries: Inapplicable; curve-net reconstruction.
- Coupling: The leaf's ancestry/path determines the reconstructed controls; leaf object remains unchanged.
- Numerical decisions: Binary64 De Casteljau reconstruction in `engineContourLoftCurves64/controls.ts`.
- Approximation: No approximation beyond the subdivision's binary64 arithmetic; no lower-degree replacement.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The operation deliberately does not cache rebuilt controls on the leaf; each call on a compact leaf rebuilds the net, preserving leaf immutability. No hidden cache exists.
- satisfied: true

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.partition

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`partition` forwards a leaf, tolerance and optional leaf cap to `src/internal/loft/engineContourLoftCurves64/partition.ts#partition`, adaptively subdividing until each piece stays within tolerance of its chord. It owns shared contour-restriction partitioning in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests leaves meeting the chord tolerance; adaptive half subdivision is bounded by tolerance, depth limit (thirty levels) and optional leaf cap.
- Shape construction: Child pieces are exact Bernstein restrictions through De Casteljau halves; already-qualified explicit nets may inherit deeper ancestry without further adaptive work.
- Spatial queries: Inapplicable; depth-first curve subdivision rather than spatial indexing.
- Coupling: Chord error, subdivision depth, leaf cap and existing ancestry are coupled so the limit refuses additional adaptive work but not an already satisfied bound.
- Numerical decisions: Binary64 De Casteljau bounds/chord checks in `engineContourLoftCurves64/partition.ts`.
- Approximation: The chord error is the declared tolerance measure and falls back to splitting while unresolved; depth/leaf limits reject rather than silently returning out-of-tolerance leaves.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless relative to a retained cache; children retain ancestry references so subsequent splits/controls reuse the source restriction without re-evaluating from the root. The input leaf is not mutated.
- satisfied: true

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.hasArea

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`hasArea` forwards points to `src/internal/loft/engineContourLoftCurves64/hasArea.ts#hasArea`, testing whether samples span an affine plane rather than a line or point. It owns shared affine-area testing in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One Boolean affine-span test is requested; the helper scans points seeking a nonzero area pair.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; direct point comparison.
- Coupling: Point coordinates are compared via an area determinant threshold consistent with the sample scale.
- Numerical decisions: Binary64 determinant check in `engineContourLoftCurves64/hasArea.ts`.
- Approximation: Boolean area-span decision based on the implementation's exact nonzero criterion.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.tessellate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`tessellate` forwards a cubic Bezier primitive, tolerance and optional leaf cap to `src/internal/loft/engineContourLoftCurves64/tessellate.ts#tessellate`, returning closed-ring knots while retaining a two-dimensional boundary. It owns shared contour primitive sampling in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests knots respecting `toleranceMm`; De Casteljau subdivision bounds chord error with leaf cap/depth limits.
- Shape construction: Knots are derived from exact restrictions of the cubic primitive preserving a two-dimensional closed boundary; no sampled fitting substitutes the curve.
- Spatial queries: Inapplicable; subdivision sampling rather than spatial search.
- Coupling: Tolerance, subdivision depth, leaf cap and closed-ring area requirement are coupled by `tessellate`/`partition`.
- Numerical decisions: Binary64 De Casteljau chord bounds in `engineContourLoftCurves64/tessellate.ts`.
- Approximation: Chord bound is the declared error of the produced polygonal ring; limits surface refusal rather than silently loosening tolerance.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; knots are newly allocated and no cache is retained.
- satisfied: true

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.exterior

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`exterior` forwards closed points to `src/internal/loft/engineContourLoftCurves64/exterior.ts#exterior`, rotating the ring to start at its farthest uniquely occurring point from its centre. It owns shared exterior seam choice in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests a rotated closed point array; one pass finds the center and farthest unique point.
- Shape construction: No new geometric coordinates are created; the existing point sequence is rotated to the selected start.
- Spatial queries: Inapplicable; direct farthest-point scan over the ring.
- Coupling: Center computation is coupled with farthest/unique-point tie handling; if all points repeat, the farthest point starts the ring as documented.
- Numerical decisions: Binary64 distance comparisons in `engineContourLoftCurves64/exterior.ts`.
- Approximation: Exact selection of an existing point under binary64 distance comparison; no geometric approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; returns rotated array per call, no cache.
- satisfied: true
