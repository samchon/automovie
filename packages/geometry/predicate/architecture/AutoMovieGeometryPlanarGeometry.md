# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.outlineCentroid

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns computing the static 2D area-weighted centroid of any closed `IAutoMovieVector2` ring with vertex-mean fallback when `|doubled| <= flat` and `{ x: NaN, y: NaN }` for an empty ring in `src/internal/planar-outline/outlineCentroid.ts` and `src/internal/planar-area/planarCentroid.ts` without caller-specific rules. Earlier checks passed across both windings, dyadic scales `2^-600..2^600`, threshold equality vs `nextUp`, and 32/64 coordinate-read controls in `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts`, `outlineCentroid.test.ts`, and `planarCentroid.test.ts` (earlier results, Route 100/100 and Geometry 6338/6338).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `planarCentroid.ts`; fuses shifted moments, reach, and perimeter into one linear pass over `n` vertices and runs the vertex-mean loop only when `|doubled| <= flat`, previously verified by 32/64 coordinate-read controls in `AutoMovieGeometryPlanarGeometry.test.ts#planar query work` (earlier Geometry result `6338/6338`).
- Shape construction: Reviewed and inapplicable; returns one 2D centroid point.
- Spatial queries: Reviewed and inapplicable; single linear pass over ring corners.
- Coupling: Reviewed and applied; Green's theorem accumulates `reach`, `perimeter`, `doubled`, `magnitude`, `momentX`, and `momentY` in one coupled pass shifted by `points[0]`, eliminating the former extra `flatDoubledArea` and `planarRounding` passes.
- Numerical decisions: Reviewed and previously verified in `planarCentroid.ts`, `exactPlanarCentroid.ts`, and `planarCentroid.test.ts` (earlier result `11/11`): bounds accumulated area and perimeter error including subnormals and falls back on extreme scales (`2^600`, `2^-400`, `fallbacks === 1` returning exact centroid) or ambiguous flatness to exact dyadic BigInt grid refinement (`integerSqrt(square << 2b)` with exact equality at `b = 0n`), while ordinary `n = 4, 16, 32` rings stay on the fast path (`fallbacks === 0`) within `<= 16 * Number.EPSILON * scale` of `exactPlanarCentroid`.
- Approximation: Reviewed and inapplicable; exact shoelace centroid formula over the polygonal ring.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests; single-pass `O(n)` evaluation shares `planarCentroid` for object and tuple rings (`AutoMovieGeometryPlanarGeometry.test.ts`, earlier Geometry result `6338/6338`). Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit of `outlineCentroid.ts`, `planarCentroid.ts`, and `exactPlanarCentroid.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.outlineHull

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns enclosing an admitted `IAutoMovieOpeningProfile` (distinct consecutive corners and `|bulge| <= 1`) with optional per-edge circular arc bulges in a conservative straight-segment ring in `src/internal/planar-outline/outlineHull.ts` and `outwardArcCorner.ts` without caller-specific rules. Earlier checks passed on both windings, four rotations, two-arc `x = +-1e308, y = 0` circles with bulges `+1`, diagonal arcs, and coordinate-read work controls in `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts` and `outlineHull.test.ts` (earlier results, Route 100/100 and Geometry 6338/6338).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `outlineHull.ts`; checks `!bulges?.some((bulge) => bulge !== 0)` and returns `points.slice()` immediately, skipping orientation and coordinate reads on straight outlines (`AutoMovieGeometryPlanarGeometry.test.ts#planar query work`, earlier Geometry result `6338/6338`).
- Shape construction: Reviewed and previously verified in `outlineHull.ts`, `outwardArcCorner.ts`, and `outlineHull.test.ts` (earlier result `11/11`): inward arcs reuse their chord directly while outward arcs insert two offset corners via exact rational normal `n = bulge * (-dy, dx) / 2` and `outwardArcCorner` directed rounding with endpoint projection compensation (`dot(error, n) >= 0`, `dot(error, t) >= 0`, retrying the alternate direction when the smaller ratio overflows and throwing `RangeError` when neither finite binary64 grid neighbor fits, previously verified on `1e308` circle arcs vs `0.75 * Number.MAX_VALUE` overflowing outward arc with edit/undo parity).
- Spatial queries: Reviewed and inapplicable; single sequential edge loop.
- Coupling: Reviewed and applied; each edge's exact normal offset depends only on the global ring winding sign and that edge's endpoints and bulge.
- Numerical decisions: Reviewed and applied; ring winding uses exact `binary64SumProductsSign` and `outwardArcCorner` rounds exact `IMotionKeyFraction` corners outward along normal and chord-away tangent (verified across both directions, four rotations, `+-1e308` circle, and overflowing `RangeError` refusal in `outlineHull.test.ts`).
- Approximation: Reviewed and applied; replacing each outward circular arc with its outward-rounded chord-aligned rectangle conservatively encloses the arc on representable inputs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests; returns a fresh vertex array without mutating `profile.outline` and takes `points.slice()` on straight outlines without reading coordinates (`AutoMovieGeometryPlanarGeometry.test.ts`, earlier Geometry result `6338/6338`). Direct construction builds no spatial, loft, winding, or skin index, and firsthand source audit of `outlineHull.ts` and `outwardArcCorner.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.placeInRing

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns classifying a 2D point as `1` inside, `0` on, or `-1` outside a closed ring of either winding by the even-odd ray rule (with optional coordinate `rounding`) in `src/internal/planar-outline/placeInRing.ts` and `classifyRayEdge.ts` without caller-specific rules. Earlier checks passed on unrelated rings, empty rings, `2^+-800` unit determinants, one-step gaps, and 32/64 coordinate-read controls in `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts` and `placeInRing.test.ts` (earlier results, Route 100/100 and Geometry 6338/6338).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `placeInRing.ts`; reads each vertex coordinate once per edge (reusing `firstX`/`firstY` and `toX`/`toY`) and returns `0` immediately on the first boundary hit (`AutoMovieGeometryPlanarGeometry.test.ts#planar query work`, earlier Geometry result `6338/6338`).
- Shape construction: Reviewed and inapplicable; point-in-ring query.
- Spatial queries: Reviewed and applied; `classifyRayEdge` rejects edges outside the padded y/x ray interval before orientation tests, while multi-probe `polygonInside` runs `classifyRayEdge` over an interval-tree index.
- Coupling: Reviewed and applied; ray parity and on-segment tests decouple across edges in one scalar closed-form loop.
- Numerical decisions: Reviewed and applied in `classifyRayEdge.ts`, `planarSideOf.ts`, and `beyondPlanarPad.ts`; uses scalar exact `orient2d` or overflow-guarded filter with `finiteBinary64Grid` BigInt fallback and exact gap residuals, previously verified on `2^+-800` unit determinants and one-step gap controls (earlier Geometry result `6338/6338`).
- Approximation: Reviewed and inapplicable; exact ray parity and exact coordinate rounding band.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free single-pass `O(n)` scalar traversal suited to single-probe demand, while multi-probe `polygonInside` reuses `classifyRayEdge` over its interval index (`AutoMovieGeometryPlanarGeometry.test.ts`, earlier Geometry result `6338/6338`). Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.planarRounding

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns computing the scale-invariant coordinate rounding bound from the maximum absolute `x` or `y` coordinate of `points` (`0` for empty) in `src/internal/planar-area/planarRounding.ts` via `nestedCoordinateRounding.ts` without caller-specific rules. Earlier checks passed across scales in `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts` and `planarSide.test.ts` (earlier Geometry result `6338/6338`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `planarRounding.ts`; scans only `x` and `y` magnitudes once to find `reach` with zero heap allocations.
- Shape construction: Reviewed and inapplicable; returns one scalar bound.
- Spatial queries: Reviewed and inapplicable; linear max reduction.
- Coupling: Reviewed and applied via closed-form `nestedCoordinateRounding(reach)`.
- Numerical decisions: Reviewed and applied; scales proportionally to binary64 `reach` across extreme scales, and internal multi-ring callers (`polygonInside`, `ringsMeet`) reuse `ringPairRounding` directly from precomputed ring extrema without concatenating rings (earlier Geometry result `6338/6338`).
- Approximation: Reviewed and inapplicable; exact binary64 rounding upper bound.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free `O(n)` reduction; internal pair callers reuse `ringPairRounding` from already-computed bounds without array concatenation (`AutoMovieGeometryPlanarGeometry.test.ts`, earlier Geometry result `6338/6338`). Builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.planarSide

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns classifying a 2D point left (`1`), right (`-1`), or on (`0`) a directed line through `from` and `to` with optional coordinate `rounding` in `src/internal/planar-outline/planarSide.ts` and `planarSideOf.ts` without caller-specific rules. Earlier checks passed on unit-determinant controls at `2^+-800` and one-step gap tests in `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts` and `planarSide.test.ts` (earlier Geometry result `6338/6338`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `planarSide.ts` and `planarSideOf.ts`; extracts scalar coordinates once with zero wrapper allocations on the fast path.
- Shape construction: Reviewed and inapplicable; returns `-1 | 0 | 1`.
- Spatial queries: Reviewed and inapplicable; single 3-point orientation predicate.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and applied; handles axis-aligned/degenerate fast paths, delegates `rounding <= 0` directly to exact scalar `orient2d`, and for `rounding > 0` runs an overflow-guarded binary64 filter (`spans < Infinity`, `size < Infinity`, `error = 16 * (EPSILON * size + MIN_VALUE)`) before falling back to exact `finiteBinary64Grid` BigInt determinant and band comparison, previously verified at `2^+-800` and one-step gaps (earlier Geometry result `6338/6338`).
- Approximation: Reviewed and inapplicable; exact orientation for `rounding === 0` and exact band comparison for `rounding > 0`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless constant-time scalar predicate passing coordinates directly into `planarSideOf` with zero wrapper allocations on the fast path (`AutoMovieGeometryPlanarGeometry.test.ts`, earlier Geometry result `6338/6338`). Builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.pointOnSegment

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns deciding whether a 2D point lies on a closed segment `[from, to]`, optionally widened by coordinate `rounding`, in `src/internal/planar-outline/pointOnSegment.ts` without caller-specific rules. Earlier checks passed on one-step gap and `2^+-800` controls in `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts` and `pointOnSegment.test.ts` (earlier Geometry result `6338/6338`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `pointOnSegment.ts`; reads x coordinates first and exits immediately on x-interval miss before reading y coordinates or invoking `planarSideOf`.
- Shape construction: Reviewed and inapplicable; boolean predicate.
- Spatial queries: Reviewed and applied; tests x and y intervals via exact gap residual helper `beyondPlanarPad` before calling `planarSideOf`.
- Coupling: Reviewed and applied sequentially in scalar closed form.
- Numerical decisions: Reviewed and applied; `beyondPlanarPad` preserves exact gap residuals at extreme scales and `planarSideOf` provides exact `orient2d` or guarded BigInt fallback, previously verified in the Geometry suite (6338/6338).
- Approximation: Reviewed and inapplicable; exact closed-segment membership or exact coordinate rounding band.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless constant-time scalar predicate keeping all six coordinates scalar across `beyondPlanarPad` and `planarSideOf` with zero wrapper allocations on the fast path (`AutoMovieGeometryPlanarGeometry.test.ts`, earlier Geometry result `6338/6338`). Builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.polygonBounds

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns computing the componentwise 2D bounding box `{ min, max }` of any `IAutoMovieVector2` sequence (infinite extrema for empty, skipping `NaN` via ordered comparisons) in `src/internal/planar-outline/polygonBounds.ts` without caller-specific rules. Earlier checks passed on unrelated polygons, `NaN`/signed-zero controls, and coordinate-read bounds in `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts` (earlier Geometry result `6338/6338`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `polygonBounds.ts`; computes only `min` and `max` in one `O(n)` pass, covered by 32/64 coordinate-read controls (`AutoMovieGeometryPlanarGeometry.test.ts#planar query work`, earlier Geometry result `6338/6338`).
- Shape construction: Reviewed and inapplicable; outputs two corner points.
- Spatial queries: Reviewed and inapplicable; single linear extrema scan.
- Coupling: Reviewed and applied per coordinate in one closed-form scan.
- Numerical decisions: Reviewed and applied; binary64 `<` and `>` comparisons are exact for finite values and previously verified on `NaN` and signed-zero inputs in `AutoMovieGeometryPlanarGeometry.test.ts#planar predicates at representable limits` (earlier Geometry result `6338/6338`).
- Approximation: Reviewed and inapplicable; exact componentwise extrema.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests; allocates only `{ min, max }`, and `polygonInside`/`ringsMeet` call `polygonBounds` once per ring feeding `ringPairRounding` directly without duplicating bounds loops (`AutoMovieGeometryPlanarGeometry.test.ts`, earlier Geometry result `6338/6338`). Builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.polygonInside

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns testing whether one simple 2D ring stays inside or on the boundary of another simple 2D ring (checking vertices, proper crossings, and exact contact-interval midpoints so concave-notch exits are caught) in `src/internal/planar-outline/polygonInside.ts` without caller-specific rules. Earlier checks passed on unrelated concave/convex rings, huge-notch, and extreme-scale controls in `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts` and `src/internal/planar-outline/polygonInside.test.ts` (earlier results, Geometry `6354/6354` and focused cases `25/25`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `polygonInside.ts`; returns immediately on `!inner.length` (`true`), `!outer.length` (`false`), padded bounding-box rejection, and single-vertex `inner.length === 1` with `builds === 0` (`polygonInside.test.ts`, earlier result `25/25`).
- Shape construction: Reviewed and inapplicable; boolean containment query.
- Spatial queries: Reviewed and applied; builds one vertical interval tree (`builds === 1`) serving ray-parity `classifyRayEdge` probes and `segmentsMeet` edge tests, pruning via `edges[lo].low > high` and `highest[mid] < low`. Earlier checks passed on `n = 32, 64` tall strips (`polygonInside.test.ts`): `visits < naivePairs / 2` and `edgeTests <= inner.length * 8` vs quadratic scans, with edit/undo parity.
- Coupling: Reviewed and applied; orders outer-vertex contacts by dominant coordinate `axis` and probes exact `contactMidpoint` points in closed form.
- Numerical decisions: Reviewed and applied; computes `ringPairRounding(subject, host)` without concatenation and uses scalar `classifyRayEdge`/`segmentsMeet`/`planarSideOf` plus exact `contactMidpoint` (earlier Geometry result `6354/6354`).
- Approximation: Reviewed and inapplicable; exact topological containment with coordinate rounding slack.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests with zero global, `WeakMap`, input-attached, or argument-passed caches (`polygonInside.ts`). Builds `0` interval trees on empty, box-rejected, or single-vertex inputs and `1` vertical interval tree on multi-vertex calls, reusing it across all inner-vertex, edge-crossing, and contact-midpoint probes (`builds === 1`, `edgeTests <= inner.length * 8` on `n = 32, 64` strips) with exact edit/undo parity (`polygonInside.test.ts` and `AutoMovieGeometryPlanarGeometry.test.ts`, earlier result `25/25`).

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.polygonIsSimple

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns deciding whether no two non-adjacent edges of a closed 2D ring cross or touch within `planarRounding(polygon, "x", "y")` (`true` immediately for `n < 4`) in `src/internal/planar-outline/polygonIsSimple.ts` via `findMeetingSides(..., "any")` without caller-specific rules. Earlier checks passed on simple, concave, comb, pad-adjacent, sliver, and self-intersecting rings in `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts`, `polygonIsSimple.test.ts`, and `findMeetingSides.test.ts` (earlier Geometry result `6338/6338`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `polygonIsSimple.ts`; calls `findMeetingSides(..., "any")` directly without diagnostic string formatting and exits on the first non-adjacent meeting while preserving `"first"` order for `planarRingCrossingFailure` (`findMeetingSides.test.ts` counts two ordered vs one boolean pair, earlier Geometry result `6338/6338`).
- Shape construction: Reviewed and inapplicable; boolean simplicity predicate.
- Spatial queries: Reviewed and applied; `findMeetingSides` sorts edge AABBs by `left`, breaks when `other.left > one.right + slack`, skips y-disjoint pairs, and exits immediately in `"any"` mode. Earlier checks passed in `src/internal/planar-outline/findMeetingSides.test.ts` (earlier result `22/22`) across `n = 32, 64` for `0` pair visits on disjoint edges and `<= 2 * n` pair visits on sparse-overlap combs vs `n * (n + 1) / 2` quadratic controls, plus edit/undo parity in `AutoMovieGeometryPlanarGeometry.test.ts`.
- Coupling: Reviewed and applied; pairwise edge-intersection checks decouple completely.
- Numerical decisions: Reviewed and applied via `segmentsMeet` with `planarRounding` and exact `orient2d` / BigInt fallback, previously verified on pad-adjacent and sliver controls (earlier Geometry result `6354/6354`).
- Approximation: Reviewed and inapplicable; exact intersection predicate with coordinate rounding slack.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests; shares `findMeetingSides(..., "any")` without duplicating sweep logic or formatting diagnostic strings (`findMeetingSides.test.ts`, earlier Geometry result `6338/6338`). One-shot edge sweep retains no spatial index across calls, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.polygonShortestEdge

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns returning the minimum Euclidean edge length of a closed 2D ring (including the closing edge, `Infinity` for empty) in `src/internal/planar-outline/polygonShortestEdge.ts` without caller-specific rules. Earlier checks passed across unrelated rings and extreme scales in `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts` and `polygonShortestEdge.test.ts` (earlier Geometry result `6338/6338`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `polygonShortestEdge.ts`; reads each vertex once, returns `0` immediately on any zero-length edge, and performs zero heap allocations.
- Shape construction: Reviewed and inapplicable; scalar edge-length metric.
- Spatial queries: Reviewed and inapplicable; single linear edge pass.
- Coupling: Reviewed and applied per edge in one closed-form scan.
- Numerical decisions: Reviewed and applied; tracks minimum squared length `dx * dx + dy * dy` on `hypotBinary64`'s unscaled normal interval `(2^-450, 2^500)` with a single final `Math.sqrt(squared)`, calling `hypotBinary64(dx, dy)` only for extreme edges (`AutoMovieGeometryPlanarGeometry.test.ts`, earlier Geometry result `6338/6338`).
- Approximation: Reviewed and inapplicable; exact binary64 edge-length evaluation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free `O(n)` traversal with one final `Math.sqrt` (`AutoMovieGeometryPlanarGeometry.test.ts`, earlier Geometry result `6338/6338`). Builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.polygonsOverlap

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns testing whether two simple nonempty 2D rings share any point via edge crossing, edge touch, or containment in `src/internal/planar-outline/ringsMeet.ts` (`ringsMeet(left, right, true)`) without caller-specific rules. Earlier checks passed on unrelated ring pairs, separated boxes, pad-adjacent overlap, and containment in `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts` and `polygonsOverlap.test.ts` (earlier Geometry result `6338/6338`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `ringsMeet.ts`; rejects separated bounding boxes (padded by `3 * rounding`) before building `sides` or calling `placeInRing`, and skips containment checks once `findMeetingSides(..., "any")` finds any meeting (`AutoMovieGeometryPlanarGeometry.test.ts#planar query work`, earlier Geometry result `6338/6338`).
- Shape construction: Reviewed and inapplicable; boolean overlap predicate.
- Spatial queries: Reviewed and applied; computes `polygonBounds` once per ring, rejects AABB-separated pairs upfront (`<= 2 * size` coordinate reads), and sweeps edges with `findMeetingSides(..., "any")`, previously verified in `findMeetingSides.test.ts` (earlier result `22/22`) across `n = 32, 64` for `0` disjoint pair visits and `<= 2 * n` comb visits vs `n * (n + 1) / 2` quadratic controls, plus edit/undo parity in `AutoMovieGeometryPlanarGeometry.test.ts`.
- Coupling: Reviewed and applied sequentially in closed form.
- Numerical decisions: Reviewed and applied; computes `ringPairRounding(left, right)` from precomputed bounds without concatenating rings and passes that same `rounding` consistently into `findMeetingSides` and `placeInRing` (earlier Geometry result `6354/6354`).
- Approximation: Reviewed and inapplicable; exact topological overlap with coordinate rounding slack.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests; shares `ringsMeet(left, right, true)` reusing the single `polygonBounds` pass per ring for `ringPairRounding`, box rejection, and containment gating without ring concatenation (`AutoMovieGeometryPlanarGeometry.test.ts`, earlier Geometry result `6338/6338`). Retains no spatial index across calls, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.segmentsMeet

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns classifying how two closed 2D segments meet (`"cross"`, `"touch"`, or `null`) with optional coordinate `rounding` while guaranteeing exact crossings never report `null` in `src/internal/planar-outline/segmentsMeet.ts` without caller-specific rules. Earlier checks passed on unrelated segment pairs, `2^+-800` determinants, and one-step gaps in `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts` and `segmentsMeet.test.ts` (earlier Geometry result `6338/6338`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `segmentsMeet.ts`; exits immediately on x-box separation before reading y coordinates, exits on y-box separation before any orientation test, short-circuits on the first `"touch"`, and skips exact fallback when `rounding <= 0` or either endpoint pair has strictly same sign.
- Shape construction: Reviewed and inapplicable; returns `"cross" | "touch" | null`.
- Spatial queries: Reviewed and applied; `apart` rejects box-separated pairs via `beyondPlanarPad` before evaluating any `planarSideOf` determinant.
- Coupling: Reviewed and applied; evaluates each endpoint sign (`sa`, `sb`, `sc`, `sd`) once and reuses all four signs across touch, strict cross, and zero-only exact fallback.
- Numerical decisions: Reviewed and applied; delegates padding to `beyondPlanarPad` and signs to scalar `planarSideOf` (exact `orient2d` or guarded BigInt fallback), guaranteeing exact crossings are never masked under nonzero `rounding` (earlier Geometry result `6338/6338`).
- Approximation: Reviewed and inapplicable; exact segment-intersection classification with optional coordinate rounding slack.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless constant-time scalar classifier reusing `sa`, `sb`, `sc`, and `sd` with zero wrapper allocations on the fast path (`AutoMovieGeometryPlanarGeometry.test.ts`, earlier Geometry result `6338/6338`). Builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true
