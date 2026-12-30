# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.footprintArea

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySpace.footprintArea](../../src/space/AutoMovieGeometrySpace.ts) returns horizontal area for an outer ring and its holes. The [holed-area control](../../src/internal/space-footprint/footprintRing.test.ts) compares the scalar with convex-piece area.

The [public control](../../src/space/AutoMovieGeometrySpace.test.ts#L271) is `src/space/AutoMovieGeometrySpace.test.ts#verifies all 17 Space operations for work bounds, prepared reuse, boundary controls, and edit/undo parity`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Read one stored double area per ring. Only overflow or unresolved cancellation calls for projected corners. There are no mesh, mass or height requests.
- Shape construction: Use the projected polygon area directly. Triangulation belongs to callers requesting faces.
- Spatial queries: Area has no witness or spatial query. A bounding rectangle cannot replace a concave boundary.
- Coupling: Subtract absolute hole contributions in declared order so reversing winding leaves area unchanged.
- Numerical decisions: [footprintDoubleArea](../../src/internal/space-footprint/footprintDoubleArea.ts) resolves uncertain shoelace signs before storage. An overflowing outer sum or a net within the subtraction error band triggers a new dyadic sum over projected vertices. Round the net once after halving. Earlier finite per-ring rounding still needs independent error bounds.
- Approximation: Compare with an independent translated exact sum near cancellation. No geometric fit is used.

For H holes expect H + 1 area reads and ordinarily zero vertex visits against at least V visits to reconstruct all rings. A fallback reads V projected vertices but never the original world points. The current numeric and count comparison is missing.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Borrow the ring values from surfaceFootprint. After a hole edit replace only the affected ring. Check unchanged outer reads and compare the result and undo with a fresh projection.

- satisfied: false

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareFootprintContains

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySpace.prepareFootprintContains](../../src/space/AutoMovieGeometrySpace.ts) prepares closed-set membership for an outer ring with holes. Its readFootprint keeps a hole boundary and excludes the strict interior.

The [public control](../../src/space/AutoMovieGeometrySpace.test.ts#L20) is `src/space/AutoMovieGeometrySpace.test.ts#classifies translated rims, adjacent points and holes in the local footprint`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reject a zero-area outer ring before preparing holes. No shape generation, height, walkability or mass contributes.
- Shape construction: Consume projected rings. An empty hole list requires no secondary index.
- Spatial queries: [preparePlanSearch](../../src/internal/space-footprint/preparePlanSearch.ts) filters hole boxes after the outer test. Include the local weld rim and retain boundary hits. Compare against testing every hole.
- Coupling: The outer ring must contain the point and no hole may classify it inside. Stop at the first strict exclusion.
- Numerical decisions: [withinFootprintRim](../../src/internal/space-footprint/withinFootprintRim.ts) resolves ambiguous distances on a dyadic grid. Check both adjacent floats at the rim and ray vertices.
- Approximation: Keep exact membership states. No fitted outline or approximate area threshold may replace the boundary rule.

With H separated holes and Q probes inside one each, require at most Q hole classifications against HQ without pruning. Geometry lacks measured candidate and sign counts.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Retain the outer reader, each hole reader and the hole plan. Rebuild after ring edits and compare translated, reversed and restored footprints with exhaustive membership.

- satisfied: false

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.footprintConvexPieces

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySpace.footprintConvexPieces](../../src/space/AutoMovieGeometrySpace.ts) returns convex pieces of a canonical XZ region. The tests cover holes, a convex octagon and an empty outline. A failed region supplies no pieces.

The [public control](../../src/space/AutoMovieGeometrySpace.test.ts#L89) is `src/space/AutoMovieGeometrySpace.test.ts#placement, containment, convex decomposition, and interior point handle holed and degenerate footprints`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Use the projected rings only. No terrain, solid extrusion or mass is requested.
- Shape construction: [canonicalRegion](../../src/internal/planar-region/canonicalRegion.ts) prepares valid rings. [trianglesOf](../../src/internal/planar-region/trianglesOf.ts) and [joinConvexPieces](../../src/internal/planar-triangulation/joinConvexPieces.ts) triangulate and merge where convexity survives. Retain source corners and shared sides.
- Spatial queries: Partition by connectivity, independent of proximity to a probe. Verify each output piece against the outer and hole boundaries.
- Coupling: Only adjacent triangles can merge. A strictly convex simple ring without holes already has one admissible piece.
- Numerical decisions: Check orientation and turning number before admitting a direct convex result. Degenerate, concave and holed inputs need the general path.
- Approximation: Compare winding, area and covered region with an independent decomposition. Equal area alone cannot rule out overlap or a filled hole.

For a simple strictly convex V-gon expect one output and zero triangulation faces against V − 2 initial triangles. General conforming rings with H holes need V + 2H − 2 triangles before joining. Current face counts are unverified.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Read the prepared plan, create fresh output vertices and retain no triangulation across calls. Compare order and geometry after reversing a ring, inserting a hole and undoing both.

- satisfied: false

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.footprintInteriorPoint

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySpace.footprintInteriorPoint](../../src/space/AutoMovieGeometrySpace.ts) selects a point in the largest convex piece. The public circle and L-shaped controls exercise direct and partitioned inputs. Empty decompositions have no anchor.

The [public control](../../src/space/AutoMovieGeometrySpace.test.ts#L203) is `src/space/AutoMovieGeometrySpace.test.ts#takes convex fast path for footprintInteriorPoint, reuses spatial indices with zero probe rebuilds, and preserves edit/undo parity`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Skip partitioning for a hole-free strictly convex simple ring. No support height, mesh extrusion or mass is needed.
- Shape construction: Average the owned projection relative to its first corner inside a proven convex ring. If a partial sum overflows, use the vector mean with exact recovery. Otherwise evaluate footprintConvexPieces and retain only the largest piece for the mean.
- Spatial queries: Verify the anchor against the original footprint including holes. There is no nearest-neighbour pruning.
- Coupling: A mean of all vertices need not lie inside a concave ring. Choose the first largest piece using strict area improvement.
- Numerical decisions: [orient2d](../../src/internal/binary64/orient2d.ts) signs plus two direction-half-plane transitions reject stars and collinear turns. Compare with exact convexity and self-intersection checks.
- Approximation: Compute the point from the prepared XZ coordinates to avoid mixing an edited borrowed source with its old plan. Check containment after final rounding.

Expect V turn decisions and zero triangulation for a strict convex V-gon against V − 2 triangles and a merge pass. Geometry lacks current direct counts and large-translation results.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuse the plan and area from footprintRing. A changed surface elevation cannot affect the anchor. Compare edits of plan coordinates, holes and undo with a fresh anchor and membership test.

- satisfied: false

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.footprintRing

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySpace.footprintRing](../../src/space/AutoMovieGeometrySpace.ts) delegates to [footprintRing](../../src/internal/space-footprint/footprintRing.ts). The result borrows the world point list and owns an XZ projection with signed double area.

The [public control](../../src/space/AutoMovieGeometrySpace.test.ts#L57) is `src/space/AutoMovieGeometrySpace.test.ts#footprintRing, footprintArea, surfaceFootprint, groundFunction, and slopeBetween hold across scales and reject degenerate planes`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Read X and Z once per source point. Ignore vertical coordinates and skip mass, normal and contact work.
- Shape construction: Retain one planar corner per input occurrence. Preserve winding and implicit closure, without adding vertices.
- Spatial queries: Projection prepares no hierarchy. Ring classification builds one separately when requested.
- Coupling: Compute the area on the stored plan. This avoids a second traversal of possibly borrowed world coordinates.
- Numerical decisions: [footprintDoubleArea](../../src/internal/space-footprint/footprintDoubleArea.ts) uses a magnitude bound and exact dyadic accumulation when the sign is uncertain. If a nonzero area underflows, the least positive magnitude with the correct sign preserves coverage. Test tiny rings independently of the rounded magnitude.
- Approximation: Projection copies represented XZ exactly. The area is rounded. Compare translated small polygons with an independent integer-grid sum.

For V vertices require V source reads against 2V for independent projection and area passes. [Translated squares](../../src/internal/space-footprint/footprintRing.test.ts) and the public proxy case lack current results.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The points field aliases the input. The plan and area describe the preparation instant. Reproject after coordinate changes and compare old plan, fresh plan and undo.

- satisfied: false

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareFootprintRingPlacement

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySpace.prepareFootprintRingPlacement](../../src/space/AutoMovieGeometrySpace.ts) returns outside, boundary or inside for a represented ring. The public case checks translated rims and neighboring binary64 probes.

The [public control](../../src/space/AutoMovieGeometrySpace.test.ts#L20) is `src/space/AutoMovieGeometrySpace.test.ts#classifies translated rims, adjacent points and holes in the local footprint`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Prepare only the plan and its edge bounds. Fewer than three vertices require no edge index. No shape or mass is built.
- Shape construction: Use the supplied order and closing edge. No triangulation or simplified outline changes the crossings.
- Spatial queries: [preparePlanSearch](../../src/internal/space-footprint/preparePlanSearch.ts) visits edges along the positive X ray, including the ring’s padded rim. Reject only a separated bound. A boundary witness terminates the walk.
- Coupling: Combine parity and rim tests in one traversal. The boundary decision takes priority over any crossings already counted.
- Numerical decisions: [edgeCrossesRay](../../src/internal/planar-intersection/edgeCrossesRay.ts) uses the half-open crossing rule. [withinFootprintRim](../../src/internal/space-footprint/withinFootprintRim.ts) compares endpoint or perpendicular distance exactly when needed.
- Approximation: Rim width comes from the local half-span, independent of translation. Require the adjoining representable points to straddle the classification correctly.

For a subdivided rectangle and a ray between vertices, expect only the intersecting vertical edges against all E edges. The [long-ring case](../../src/internal/space-footprint/footprintRing.test.ts) counts coordinate reads but needs current visit and exact-predicate counts.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Keep one edge hierarchy with original ordinals. A changed plan needs a new reader. Compare the first and later probes, reversed winding, coordinate edits and undo with direct parity and distance checks.

- satisfied: false

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.surfaceFootprint

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySpace.surfaceFootprint](../../src/space/AutoMovieGeometrySpace.ts) projects an authored outer polygon and each hole through footprintRing. The projected record supports area, membership and convex partitioning. [preparePlanRing](../../src/internal/space-footprint/preparePlanRing.ts) uses that projection when a reader needs edges.

The [public control](../../src/space/AutoMovieGeometrySpace.test.ts#L271) is `src/space/AutoMovieGeometrySpace.test.ts#verifies all 17 Space operations for work bounds, prepared reuse, boundary controls, and edit/undo parity`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Read each ring once and skip surface height, material, mass and walkability.
- Shape construction: Retain one projected ring per boundary. Missing holes yield an empty list. No side faces or caps are requested.
- Spatial queries: Only construct a containment plan when a later reader requests membership.
- Coupling: Keep the authored outer and hole roles even when their winding matches. Do not infer roles by size.
- Numerical decisions: Use [footprintDoubleArea](../../src/internal/space-footprint/footprintDoubleArea.ts) independently per projection. Check reversed rings and translated coordinates with an exact reference.
- Approximation: XY plan records copy world XZ without scaling. Validate the area and footprint independently of height.

V total vertices require V source reads. Reprojecting independently for area and containment needs 2V. Geometry needs a current count on a holed surface.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Share the footprint through prepareSurface. A height-only edit does not change a ring. Compare unchanged data and new readings after hole edits and undo.

- satisfied: false

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.groundFunction

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySpace.groundFunction](../../src/space/AutoMovieGeometrySpace.ts) normalizes a scalar or an authored height function to one callable operation. The public case checks callback identity and a constant on arbitrary XZ inputs.

The [public control](../../src/space/AutoMovieGeometrySpace.test.ts#L271) is `src/space/AutoMovieGeometrySpace.test.ts#verifies all 17 Space operations for work bounds, prepared reuse, boundary controls, and edit/undo parity`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A supplied callback needs no geometry, sampling, mass or new wrapper. A scalar needs only a constant reader.
- Shape construction: No mesh or heightfield is generated. The caller owns any construction inside a supplied callback.
- Spatial queries: Do not look for a surface or constrain the callback’s domain. Both coordinates pass through unchanged.
- Coupling: Preserve callable identity and effects. A scalar has no dependence on either coordinate.
- Numerical decisions: Dispatch by the input variant without numeric predicates. Check signed zero and callback exceptions by observation.
- Approximation: Return the supplied scalar or callback result unchanged. No interpolation is introduced.

For Q requests the adapter adds zero callback invocations during setup, against a pre-sampling strategy with positive calls. Geometry lacks current identity and effect results.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Only the scalar closure or borrowed function survives. Mutations observed by a callback remain observable. Compare an edited scalar and undo with fresh adapters.

- satisfied: false

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareHeightAt

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySpace.prepareHeightAt](../../src/space/AutoMovieGeometrySpace.ts) returns the height of the highest eligible ground only if it is walkable. A nonwalkable roof can occlude a walkable floor. The test varies the below limit.

The [public control](../../src/space/AutoMovieGeometrySpace.test.ts#L138) is `src/space/AutoMovieGeometrySpace.test.ts#prepareSpace, prepareHeightAt, prepareIsWalkable, prepareSurfaceAt, prepareSurfaceHeightAt, and prepareSupportContacts resolve stacked and non-walkable levels`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Prepare surface heights and the walkable ID set once. No normal, body geometry or mass is needed.
- Shape construction: Use projected rings from prepareSpace or its supplied result. No mesh or sampled height approximation is constructed.
- Spatial queries: [prepareGroundUnder](../../src/internal/surface-ground/prepareGroundUnder.ts) uses a plan hierarchy, exact footprint membership and original index ties. Compare roof holes, rims and overlapping decks with all surfaces.
- Coupling: Select before testing walkability. Filtering the input list first would reveal hidden walkable levels.
- Numerical decisions: Include the declared weld allowance for the below cutoff. Height zero remains distinct from a miss.
- Approximation: Evaluate the selected rule directly. A clamped lattice must return the same height as an independent cell evaluation.

With S disjoint surfaces and Q interior requests require Q candidate height calls against SQ in an unpruned traversal. The [candidate control](../../src/internal/surface-ground/prepareGroundUnder.test.ts) needs current results.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Supplied prepared surfaces reuse projections. The height reader retains a plan and walkable membership. Compare walkability and elevation edits with fresh answers after undo, counting unchanged footprint builds separately.

- satisfied: false

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareIsWalkable

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySpace.prepareIsWalkable](../../src/space/AutoMovieGeometrySpace.ts) answers whether prepareHeightAt found a walkable top surface. It handles uncovered points, zero elevation and occluding roofs with one definition.

The [public control](../../src/space/AutoMovieGeometrySpace.test.ts#L138) is `src/space/AutoMovieGeometrySpace.test.ts#prepareSpace, prepareHeightAt, prepareIsWalkable, prepareSurfaceAt, prepareSurfaceHeightAt, and prepareSupportContacts resolve stacked and non-walkable levels`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Read the same height decision. No second membership, normal, shape or mass computation is needed.
- Shape construction: Use existing footprints and their hole boundaries through the height reader. No new geometry represents walkability.
- Spatial queries: [prepareGroundUnder](../../src/internal/surface-ground/prepareGroundUnder.ts) chooses one eligible winner. Compare the boolean with the topmost qualifying surface in declaration order.
- Coupling: Test against null, preserving a legitimate zero height. Walkability belongs to the winner only.
- Numerical decisions: Reuse the height comparison including ties and the below allowance. No additional numeric predicate applies.
- Approximation: Membership is discrete. Compare exact booleans across roof edges and vertical thresholds.

One height query per point replaces separate surface and elevation queries. The 16 and 32 surface [reuse cases](../../src/space/AutoMovieGeometrySpace.test.ts#L203) lack current operation counts.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuse the bound reader at every probe. A change to the walkable list requires fresh membership. Check old and new results, including undo, without reprojecting valid rings.

- satisfied: false

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareSpace

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySpace.prepareSpace](../../src/space/AutoMovieGeometrySpace.ts) collects prepareSurface results in authored order. Height, support and identity queries can consume the same footprint data.

The [public control](../../src/space/AutoMovieGeometrySpace.test.ts#L203) is `src/space/AutoMovieGeometrySpace.test.ts#takes convex fast path for footprintInteriorPoint, reuses spatial indices with zero probe rebuilds, and preserves edit/undo parity`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Prepare all requested footprints once. Defer terrain sampling, mesh construction and mass. A footprint-only caller needs no plan search.
- Shape construction: Preserve each original polygon and hole through the prepared surface. No tessellation occurs.
- Spatial queries: Ground queries need one index for the requested reader. Independent preparations are separate requests. Count the builds separately from projection.
- Coupling: Keep surface order across projection and query construction. Shared surface IDs do not establish geometry identity.
- Numerical decisions: Use each ring’s certified area path. Ground ties still refer to input ordinals.
- Approximation: Use exact represented projections. Compare fresh records and ordered support answers before and after changes.

For V vertices and Q readers using the supplied preparation expect V source projections against QV independent projections. The [coordinate-read case](../../src/internal/space-footprint/footprintRing.test.ts) lacks current execution.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Keep projections in the explicit result. There is no cross-request store. Check that projected data remains reusable across appearance-only and walkability edits and that a changed polygon and undo match fresh preparation.

- satisfied: false

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareSurface

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySpace.prepareSurface](../../src/space/AutoMovieGeometrySpace.ts) pairs a borrowed surface with its prepared surfaceFootprint, including all authored holes. The public proxy case counts polygon reads.

The [public control](../../src/space/AutoMovieGeometrySpace.test.ts#L271) is `src/space/AutoMovieGeometrySpace.test.ts#verifies all 17 Space operations for work bounds, prepared reuse, boundary controls, and edit/undo parity`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Read geometry coordinates only. Appearance, elevation and mass do not affect the footprint.
- Shape construction: Build one projection for the outer ring and each hole. No solid or triangulation is required.
- Spatial queries: A later containment reader consumes this result. No search is run for an unqueried surface.
- Coupling: Keep the source identity paired with its own projection so a different surface cannot supply its holes.
- Numerical decisions: Delegate winding and degeneracy to [footprintDoubleArea](../../src/internal/space-footprint/footprintDoubleArea.ts). Compare each stored sign independently.
- Approximation: No simplification or fitting changes the projected corners. Compare all XZ values with the source.

Expect one source read per corner against two when projection is recreated for both area and containment. Geometry lacks current measured reads across independent consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Retain the surface reference and its projection. Update changed geometry explicitly. Check appearance-only reuse and coordinate edit and undo against fresh records.

- satisfied: false

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareSupportContacts

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySpace.prepareSupportContacts](../../src/space/AutoMovieGeometrySpace.ts) projects each input XZ point down to the first highest eligible support, omitting misses and preserving order. It computes static points without contact dynamics.

The [public control](../../src/space/AutoMovieGeometrySpace.test.ts#L138) is `src/space/AutoMovieGeometrySpace.test.ts#prepareSpace, prepareHeightAt, prepareIsWalkable, prepareSurfaceAt, prepareSurfaceHeightAt, and prepareSupportContacts resolve stacked and non-walkable levels`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Request only the winning height. No normal, walkability, mass or collision solve contributes.
- Shape construction: Reuse the projected polygons and holes. Emit one point per successful projection without constructing contact meshes.
- Spatial queries: [prepareGroundUnder](../../src/internal/surface-ground/prepareGroundUnder.ts) prunes disjoint plans. Verify every returned XZ against the selected footprint and Y against its rule. Include above-roof and below-roof probes.
- Coupling: Each point has its own below cutoff. One failed projection must not remove its neighbors.
- Numerical decisions: Use the original ordinal on equal heights and include closed rims. No new predicate is introduced.
- Approximation: Copy X and Z exactly and evaluate the height at that location. No averaged contact plane is substituted.

With P points and S disjoint surfaces expect one hierarchy and at most P containing candidates against PS exhaustive checks. Ordered contacts and candidate counts remain unverified.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One preparation serves repeated footprint arrays. Compare empty input, changing point heights, surface edits and undo with fresh vertical queries. Ensure retained projections are not rebuilt at a probe.

- satisfied: false

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareSurfaceAt

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySpace.prepareSurfaceAt](../../src/space/AutoMovieGeometrySpace.ts) returns the winning borrowed surface, including a nonwalkable roof, or null over a miss. The public stacked-level case distinguishes it from walkable height.

The [public control](../../src/space/AutoMovieGeometrySpace.test.ts#L138) is `src/space/AutoMovieGeometrySpace.test.ts#prepareSpace, prepareHeightAt, prepareIsWalkable, prepareSurfaceAt, prepareSurfaceHeightAt, and prepareSupportContacts resolve stacked and non-walkable levels`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only containment and height affect selection. Omit walkable membership, model construction and mass.
- Shape construction: Read prepared footprints. Return the actual record by identity without copying its polygon.
- Spatial queries: [prepareGroundUnder](../../src/internal/surface-ground/prepareGroundUnder.ts) chooses the highest qualifying hit and breaks height ties by source index. Compare identity against an exhaustive scan through holes.
- Coupling: Bind an ordered surface list to the index. A different walkable list cannot change the winner.
- Numerical decisions: Respect the query’s below limit including the weld allowance. No new tolerance decides identity.
- Approximation: Use the original height law and exact record identity. Do not interpolate between surfaces.

One candidate selection per probe replaces separate index and repeated verification scans. Geometry still needs identity, visit and tie counts on the same inputs.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Hold the source references and index in one reader. Compare a reordered list, edited surface elevation and undo against a fresh lookup, checking that earlier readers preserve their original ordering.

- satisfied: false

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareSurfaceContains

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySpace.prepareSurfaceContains](../../src/space/AutoMovieGeometrySpace.ts) delegates to prepareFootprintContains on either the supplied prepared surface or one new prepareSurface result. Tests exercise a borrowed polygon read counter.

The [public control](../../src/space/AutoMovieGeometrySpace.test.ts#L271) is `src/space/AutoMovieGeometrySpace.test.ts#verifies all 17 Space operations for work bounds, prepared reuse, boundary controls, and edit/undo parity`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A supplied footprint skips every source polygon read. Ignore height, normals, walkability and mass.
- Shape construction: Use projected outer and hole rings directly. No tessellation or face filtering is needed.
- Spatial queries: [preparePlanSearch](../../src/internal/space-footprint/preparePlanSearch.ts) indexes closed boundaries and hole extents. Compare each result with direct parity and rim membership.
- Coupling: A hole excludes only its strict interior. The same XZ decision serves sloped and flat surfaces.
- Numerical decisions: [withinFootprintRim](../../src/internal/space-footprint/withinFootprintRim.ts) resolves close edge decisions on the original plan coordinates. Test both neighbors of the threshold.
- Approximation: Return the discrete membership at the supplied point. No fitted polygon or approximate witness is used.

With a retained footprint of V corners expect zero source reads during reader setup against V on fresh setup. Measure edge visits and sign counts separately. Current counts are unavailable.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Keep the prepared containment function for later probes. A height edit leaves it valid. Compare changed holes and undo against a fresh reader without reusing stale bounds.

- satisfied: false

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareSurfaceHeightAt

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySpace.prepareSurfaceHeightAt](../../src/space/AutoMovieGeometrySpace.ts) uses [prepareSurfaceGround](../../src/internal/surface-ground/prepareSurfaceGround.ts) for an admitted height rule at XZ. The caller decides whether footprint membership matters.

The [public control](../../src/space/AutoMovieGeometrySpace.test.ts#L138) is `src/space/AutoMovieGeometrySpace.test.ts#prepareSpace, prepareHeightAt, prepareIsWalkable, prepareSurfaceAt, prepareSurfaceHeightAt, and prepareSupportContacts resolve stacked and non-walkable levels`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Read only the height law. No polygon, hierarchy, normal evaluation or mass is required.
- Shape construction: [prepareGroundRule](../../src/internal/surface-ground/prepareGroundRule.ts) reads a constant, plane, graded rule or bilinear lattice without building triangles.
- Spatial queries: There is no competing support. Direct evaluation avoids a topmost search and includes points outside the polygon.
- Coupling: Use the represented cell for both interpolation weights. A missing stored value contributes zero.
- Numerical decisions: [prepareLatticeCell](../../src/internal/surface-ground/prepareLatticeCell.ts) checks nominal indices against represented knots and uses ordered search when rounding changes the cell.
- Approximation: Compare clamped, seam and interior heights with an independent evaluation. A scalar callback outside the lattice is not consulted.

A knot needs one height read and an interior point at most four against four for unconditional interpolation. Geometry lacks current per-branch counts.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One prepared rule serves repeated requests. Reprepare after a changed lattice or plane, then check undo. A footprint-only change must not alter the numerical law.

- satisfied: false

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.slopeBetween

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySpace.slopeBetween](../../src/space/AutoMovieGeometrySpace.ts) delegates to [slopeBetween](../../src/internal/surface-ground/slopeBetween.ts) for the plane through two heights with zero transverse gradient. A collapsed XZ direction throws.

The [public control](../../src/space/AutoMovieGeometrySpace.test.ts#L57) is `src/space/AutoMovieGeometrySpace.test.ts#footprintRing, footprintArea, surfaceFootprint, groundFunction, and slopeBetween hold across scales and reject degenerate planes`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Two supplied endpoint coordinates determine all coefficients. No mesh, support index or mass is required.
- Shape construction: Represent the plane by two slopes and one intercept. A sampled strip is unnecessary.
- Spatial queries: Known endpoints replace geometric search. Check that both lie on the returned plane.
- Coupling: Project the height change along the normalized horizontal difference. The orthogonal slope is zero by construction.
- Numerical decisions: Scale an overflowing difference before division and normalize by the largest horizontal component. Test near-collapsed spans and extreme ratios independently.
- Approximation: [planeHeight](../../src/internal/surface-ground/planeHeight.ts) computes the intercept with a roundoff filter and exact fallback. Check final endpoint residuals and cross-slope error, especially after translation.

One closed form with constant storage replaces a generic constraint solve. The [scale controls](../../src/internal/surface-ground/slopeBetween.test.ts) need current residual and work results.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned plane stands alone. Use it for repeated probes, then compare an endpoint edit, a common translation and undo with fresh coefficients and heights.

- satisfied: false
