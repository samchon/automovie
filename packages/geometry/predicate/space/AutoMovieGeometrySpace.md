# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.footprintArea

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`footprintArea` computes plan area with hole subtraction directly in `src/space/AutoMovieGeometrySpace.ts`, using stored ring double areas for the common path and exact dyadic `footprintAreaUnits` in `src/internal/space-footprint/footprintAreaUnits.ts` for cancellation or overflow. It works for every admitted footprint and performs no mass or volume integration.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the net plan area in square metres is produced.
- Shape construction: No shape is built; the footprint's outer and hole double areas are summed.
- Spatial queries: No spatial query is performed.
- Coupling: Fast binary64 summation and exact dyadic fallback are coupled by the cancellation test so the same area law applies at all scales.
- Numerical decisions: The exact path is taken when rings overflow or net area is below the cancellation guard, returning a correctly rounded dyadic quotient; otherwise the floating sum is within one part in 1024.
- Approximation: The documented relative error under 1/1024 is the floating-path guarantee; small or overflowing cases are summed exactly.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function reads the supplied footprint only with no retained state; exact fallback recomputes only when required by the numerical guard.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareFootprintContains

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareFootprintContains` builds a prepared XZ membership closure over a footprint via the file-local `readFootprint` and `readRing` helpers, using `preparePlanRing` and `preparePlanSearch` for holes. It handles empty, simple and holed footprints and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the footprint containment predicate is prepared.
- Shape construction: Ring bounds and hole locators are prepared once; zero-area outer rings return a false predicate.
- Spatial queries: Point classification checks the outer ring and prunes hole checks using the prepared hole bounds search.
- Coupling: Outer and hole ring readers share one plan placement convention so holes are subtracted from the outer inside.
- Numerical decisions: Classification uses the prepared planar ring placement rule including boundary inclusion; hole bounds are outward bounds for safe pruning.
- Approximation: No simplification of the planar rings is introduced; classification is exact to the ring vertices.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

All ring bounds and hole search structures are built once in the closure and reused by every probe; no hidden cache exists.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.footprintConvexPieces

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`footprintConvexPieces` uses file-local `divideFootprint` with `canonicalRegion`, `trianglesOf` and `joinConvexPieces` to cut any admitted footprint into convex pieces with the authored corners, wound from X toward Z. It returns an empty list when the footprint bounds no region and computes no physical property.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the convex piece polygons are produced.
- Shape construction: Simple strictly convex hole-free rings are returned as one piece without triangulation; other footprints are canonicalized, triangulated and convex-merged with shared full sides.
- Spatial queries: No spatial query is performed beyond planar triangulation within the footprint boundary.
- Coupling: Canonical region cleanup, triangulation and convex merging are coupled so pieces partition the footprint without holes or overlaps.
- Numerical decisions: Winding and orientation use exact planar predicates; invalid canonicalization returns no pieces.
- Approximation: Convex decomposition is exact for the cleared polygon input; degenerate input yields no pieces.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call decomposes the supplied footprint without retained state; the convex fast path avoids triangulation when the ring qualifies.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.footprintInteriorPoint

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`footprintInteriorPoint` returns a representative interior anchor: the vertex mean for simple strictly convex hole-free rings, otherwise the mean of the widest convex piece from `divideFootprint`. It handles every admitted footprint, returns null when no region exists and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only one interior point coordinate pair is produced.
- Shape construction: Convex fast path averages offsets from the first corner; general path decomposes into convex pieces and selects the largest by double area.
- Spatial queries: The general path compares piece areas to select the widest witness before averaging its vertices.
- Coupling: Piece decomposition and area comparison are coupled so the returned mean belongs to an admitted convex piece inside the footprint.
- Numerical decisions: Offset accumulation guards overflow and falls back to vector mean; area comparisons use derived double areas.
- Approximation: The mean point is an interior anchor of the chosen convex piece; the fast-path mean is exact for strictly convex rings, and no further approximation is made.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The call computes one point from the supplied footprint without cache; convex fast path avoids unnecessary decomposition.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.footprintRing

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`footprintRing` delegates to `src/internal/space-footprint/footprintRing.ts#footprintRing`, preparing a borrowed world ring and its owned XZ projection for any admitted 3D ring. It computes no volume, mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the footprint ring record with projected plan and double area is produced.
- Shape construction: The 3D points are borrowed and projected to XZ; signed double area is computed for the planar loop.
- Spatial queries: No spatial query is performed.
- Coupling: Projected plan and double area derive from the same ring order so winding and area agree.
- Numerical decisions: Projection copies binary64 coordinates and computes double area in binary64 with the helper's accumulation policy.
- Approximation: Projection to XZ is exact; the ring loop itself is retained without simplification.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The helper borrows the input points and stores only its projected plan; no global cache is used and callers own the returned record.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareFootprintRingPlacement

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareFootprintRingPlacement` builds an XZ ring placement reader through the file-local `readRing` and `preparePlanRing`, returning inside, outside or on-rim classification including the rim. It covers every admitted ring and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the ring placement predicate is prepared.
- Shape construction: Plan bounds and segment placement data are prepared once for the ring.
- Spatial queries: Point classification checks the prepared ring's bounds, edges and interior with boundary inclusion.
- Coupling: Bounds pruning and exact edge crossing tests are coupled so boundary points are reported as rim rather than outside.
- Numerical decisions: Ring classification uses exact orientation predicates where the prepared plan ring requires them, including boundary handling.
- Approximation: No ring vertex simplification is applied.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The ring is prepared once and its placement closure reused by every probe without rebuilding; no hidden cache exists.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.surfaceFootprint

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`surfaceFootprint` projects a surface's outer polygon and holes into a footprint record via `footprintRing`. It handles every admitted surface with any number of holes and computes no physical property.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the footprint record with rings is produced.
- Shape construction: Each polygon is projected with `footprintRing`; no new surface geometry is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: Outer and hole rings are produced by the same projection so footprints align with the surface's polygon order.
- Numerical decisions: Coordinate projection and double-area signs follow `footprintRing` exactly.
- Approximation: No simplification beyond the ring projection is introduced.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function returns fresh footprint records from the supplied surface with no cache; each ring borrows the surface's point arrays.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.groundFunction

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`groundFunction` adapts a scalar height into a constant two-argument function or returns a supplied ground callback unchanged. It accepts every admitted scalar or callback and computes no geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the two-argument ground height function is returned.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed until the returned function is called.
- Coupling: The scalar branch captures the single height, while the callback branch preserves the caller's own rule.
- Numerical decisions: The scalar is returned exactly without modification; no tolerance exists.
- Approximation: No approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

No state beyond the caller's own callback or constant is retained; no cache exists.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareHeightAt

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareHeightAt` prepares a walkable-ground height reader over a space and optional prepared space by filtering surfaces by `space.walkable` and using the file-local `prepareTopmostSurface`. It handles every admitted space and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the height of the topmost walkable surface under a point is returned.
- Shape construction: Prepared rings, footprints and height rules are built once; repeated footprints share one reader.
- Spatial queries: Queries find the topmost surface at or below the optional height, then apply the walkable mask by original surface ordinal.
- Coupling: Surface ordinals and walkability flags are coupled through the topmost index so filtering happens after correct topmost selection.
- Numerical decisions: Topmost selection and footprint containment use the prepared ring classification and height comparisons.
- Approximation: Height rules use each surface's declared rule (plane, constant or lattice interpolation); no extra approximation is added.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared topmost structure and shared footprint readers are built once per call and reused across probes; callers can supply an existing prepared space to avoid rebuilding, and no hidden cache exists.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareIsWalkable

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareIsWalkable` wraps `prepareHeightAt` in the same file to return whether the walkable-ground query returns a height. It accepts every admitted space and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the walkable boolean at an XZ point is produced.
- Shape construction: All preparation is delegated to `prepareHeightAt`.
- Spatial queries: The predicate is equivalent to the height query returning non-null, inheriting its topmost-surface pruning.
- Coupling: The boolean is coupled to the height reader so walkability cannot disagree with reported height.
- Numerical decisions: The null/non-null decision uses the same prepared comparisons as `prepareHeightAt`.
- Approximation: No additional approximation beyond the height reader's surface rules.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The height reader is prepared once and reused by all boolean probes; no hidden cache is used.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareSpace

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSpace` prepares every authored surface's footprint for repeated queries by mapping `prepareSurface` over `space.surfaces`. It handles every admitted space and computes no physical property.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the prepared space record with each surface and footprint is produced.
- Shape construction: Each surface footprint is projected via `surfaceFootprint`; the original surface is borrowed.
- Spatial queries: No query is run; preparation only builds footprint rings and bounds data.
- Coupling: Wrapped surfaces and their footprints stay paired in authored order so later readers retain surface ordinals.
- Numerical decisions: Projection and area calculations follow `surfaceFootprint` exactly.
- Approximation: No approximation beyond the surface's own polygon representation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Preparation runs once per call and its result is returned for reuse by all space query readers; repeated calls on same input rebuild independently with no hidden cache.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareSurface

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSurface` returns a prepared surface record borrowing the surface and its actual outer-and-hole footprint from `surfaceFootprint`. It applies to every admitted surface and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the borrowed surface and footprint pair is produced.
- Shape construction: The footprint is projected from the surface polygon and holes; no other geometry is built.
- Spatial queries: No spatial query is performed.
- Coupling: Borrowed surface and footprint stay paired so consumers can query either by id or geometry.
- Numerical decisions: Footprint projection follows `surfaceFootprint` rules exactly.
- Approximation: No approximation beyond ring projection.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call creates one prepared record from its surface with no cache; repeated calls return equivalent records.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareSupportContacts

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSupportContacts` builds a projection reader from footprint query points to the topmost ground contacts of a prepared space via `prepareTopmostSurface`. It covers every admitted space and footprint list and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the world contact points where each footprint point meets topmost ground are returned.
- Shape construction: Prepared surface footprints and height rules are reused; each contact is the footprint XZ at the selected surface height.
- Spatial queries: Each query point selects topmost surface at or below its stated height, prunes via prepared footprint bounds and yields a contact or skip.
- Coupling: Topmost selection and height evaluation couple into the returned Y coordinate for each surviving point.
- Numerical decisions: Height comparisons and footprint membership use the prepared readers' binary64 rules.
- Approximation: Contacts inherit the surface's height-rule interpolation; skipped points have no ground and are omitted.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The topmost reader and prepared space are built once and reused across contact probes; callers can supply a prepared space to avoid recomputing footprints, and no hidden cache exists.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareSurfaceAt

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSurfaceAt` prepares a reader returning the surface chosen as topmost ground under a point, walkable or not. It applies to every admitted space and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the selected surface reference or null is returned.
- Shape construction: Topmost selection data is built once from prepared footprints and height rules.
- Spatial queries: Queries use the same topmost-at-or-below rule and bounds pruning as height queries, then map index to surface.
- Coupling: Prepared surface order and index mapping couple selection to the returned surface reference.
- Numerical decisions: Footprint containment and height comparison follow prepared space readers exactly.
- Approximation: Surface identity is exact; height rules of that surface are not evaluated here beyond selection.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The topmost structure is built once and reused across probes; supplied prepared spaces avoid rebuilding, with no hidden cache.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareSurfaceContains

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSurfaceContains` prepares horizontal membership for a surface's actual outer-and-hole footprint through `prepareFootprintContains`, accepting an optional prepared surface. It covers every admitted surface and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the footprint containment predicate is returned.
- Shape construction: If no prepared surface is supplied, its footprint is projected once; containment structures are prepared over that footprint.
- Spatial queries: Point membership uses the prepared outer ring and pruned hole checks.
- Coupling: The surface footprint and prepared containment share one ring projection so holes match the surface.
- Numerical decisions: Planar ring classification follows the prepared footprint ring rules exactly.
- Approximation: No approximation beyond ring vertices.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Callers may pass a prepared surface to reuse its footprint; otherwise preparation occurs once per call and no hidden cache exists.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareSurfaceHeightAt

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSurfaceHeightAt` delegates to `src/internal/surface-ground/prepareSurfaceGround.ts#prepareSurfaceGround`, preparing height in metres at finite XZ points for a height surface. It applies to every admitted height rule, independent of footprint containment, and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the scalar height function is prepared.
- Shape construction: The height surface's rule is specialized once; no mesh is built.
- Spatial queries: Each query evaluates the rule directly at the point, with lattice readers interpolating and clamping outside extent.
- Coupling: Surface kind and its prepared height evaluator are coupled so all queries follow one rule.
- Numerical decisions: Binary64 plane/lattice arithmetic is used; missing lattice samples contribute zero as documented.
- Approximation: Lattice surfaces interpolate between stored knots and clamp beyond extent; no footprint check is performed by this function.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The height evaluator is prepared once and reused across point queries without rebuilding; no hidden cache exists.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.slopeBetween

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`slopeBetween` delegates to `src/internal/surface-ground/slopeBetween.ts#slopeBetween`, returning the plane height rule climbing from one point to another and staying level across that direction. It refuses two points sharing a ground plan position and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the plane height rule (origin height and XZ slopes) is produced.
- Shape construction: The plane is derived directly from the two endpoints without building a polygon.
- Spatial queries: No spatial query is performed.
- Coupling: Endpoints define both grade direction and anchor height in one plane rule so end heights match the inputs.
- Numerical decisions: Horizontal displacement uses binary64 distance/slope calculation; equal plan positions are refused rather than dividing by zero.
- Approximation: The plane is exact through the two points for the stated level-across direction.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The computation reads two points and returns plain plane data with no retained cache.

- satisfied: true
