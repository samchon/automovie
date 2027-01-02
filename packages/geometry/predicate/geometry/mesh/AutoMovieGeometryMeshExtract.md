# src/geometry/mesh/AutoMovieGeometryMeshExtract.ts#AutoMovieGeometryMeshExtract.projectParallelSections

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`projectParallelSections` forwards vertices, faces, cuts and axis to `src/internal/mesh-building/projectParallelSections.ts#projectParallelSections`, binning vertices once and emitting merged disjoint intervals along both transverse axes using the half-open crossing rule. It owns shared parallel-section projection in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests merged intervals per cut along two transverse axes; work bins vertices once and visits crossing edges once per cut/axis.
- Shape construction: Inapplicable; existing triangle/quad mesh is projected, with quad diagonals handled as declared (`0-2`), and intervals merged per cut.
- Spatial queries: Cuts are strictly ascending and vertices are binned once so interval generation avoids rescanning all vertices per cut; no global spatial tree is built.
- Coupling: Cut planes, vertex half-open crossing rule (shared with `outline`) and both transverse axes are coupled through the single binning pass.
- Numerical decisions: Binary64 coordinate binning/crossings in `projectParallelSections.ts`; half-open rule handles vertices exactly on cut planes.
- Approximation: Exact projection of the supplied mesh edges under the stated half-open crossing rule; merged intervals are disjoint.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; vertex bins and interval outputs are local and discarded.
- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshExtract.ts#AutoMovieGeometryMeshExtract.IUpright.cut

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IUpright.cut` is implemented by the reader returned from `prepareUpright`/`prepareAlong` (`AutoMovieGeometryMeshExtract.ts#upright`/`outlineWithHeights`), reading one horizontal section cut at millimetres above the floor with optional directions and bridge gap closure. It owns shared section-cut queries in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one section cut; a single-station `outlineWithHeights` invocation computes crossings, chains, flags, extremes and outer boundaries.
- Shape construction: Exact triangle-edge crossings form segments chained into loops/boundaries; outer boundaries join open chains up to `bridge` and drop enclosed pieces, with bridged/unclosed flags as documented.
- Spatial queries: Prepared vertex heights and a lazy triangle index (`sectionReader`, built when a second cut is requested) avoid reprojecting vertices; one-station cuts scan directly.
- Coupling: Directions, jump flagging, bridge closure and owner mask selection are coupled per cut; height outside `(0,span]` returns an empty section immediately.
- Numerical decisions: Binary64 plane crossings with the half-open vertex rule in `outlineWithHeights`/`sectionCoordinate`; jump flags compare station extremes against requested threshold.
- Approximation: Exact mesh-plane section crossings; chain bridging is explicit by requested `bridge` in millimetres and flagged; no hidden simplification.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The captured reader owns copied positions/indices/heights and reuses them across cuts, building the triangle index once per reader (`sectionReader`) and memoizing the last cut per selection slot with argument equality checks returning a clone. Cache is scoped to the explicit prepared reader; no global/hidden input cache exists.
- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshExtract.ts#AutoMovieGeometryMeshExtract.IUprightCapture.select

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`IUprightCapture.select` is implemented by `view(admit)` in `AutoMovieGeometryMeshExtract.ts#upright`, returning a new view over the same captured coordinates/bounds/triangle index with a different owner predicate. It owns owner-filtered section views in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only a new filtered reader is requested; owner selection precomputes a per-vertex mask once for that view.
- Shape construction: Inapplicable; no geometry is rebuilt; the view shares captured positions/indices/heights and full-mesh floor/crown.
- Spatial queries: Reuses the capture's lazy triangle index across views; each view maintains its own last-cut cache slot.
- Coupling: Owner charts, mask creation, selected flag and cut options are coupled per view; without owner charts every selection takes the whole mesh.
- Numerical decisions: Boolean owner predicate results become a `Uint8Array` mask; no coordinate arithmetic is changed by selection.
- Approximation: No approximation; selection only filters triangle inclusion without moving points.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The new view shares the capture's owned coordinate arrays and lazy triangle index rather than reprojecting vertices, and keeps its own bounded last-cut cache; state is explicit in returned views with no global cache.
- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshExtract.ts#AutoMovieGeometryMeshExtract.prepareUpright

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareUpright` forwards a metre mesh and optional owner predicate to `prepareAlong` with Y-up axes, returning a captured upright reader with floor/crown and section cuts in millimetres. It owns shared Y-up reader preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests a reusable upright capture; mesh positions/indices are copied once and scaled to millimetres.
- Shape construction: No new surface is built; the capture stores scaled vertex positions/heights, a section frame at the floor, and optional owner chart.
- Spatial queries: A lazy triangle index is prepared on demand when cuts need it; the full-mesh floor/crown are computed from referenced vertices for all views.
- Coupling: Mesh positions/indices, optional owners/coordinates and the include predicate are coupled into the capture; without charts or predicate both views coincide.
- Numerical decisions: Metre-to-millimetre scaling (`*1000`) and dot-product height in binary64; vertical Y case preserves zero-projection sign as implemented.
- Approximation: No approximation; captures the exact supplied mesh in millimetres.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned capture owns its copied coordinate/height arrays and reuses them across cuts and `select` views; no global cache exists.
- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshExtract.ts#AutoMovieGeometryMeshExtract.prepareAlong

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareAlong` forwards a metre mesh, orthonormal axes and optional owner predicate to the internal capture builder (`AutoMovieGeometryMeshExtract.ts#upright`), returning an axis-aligned section reader in millimetres. It owns shared arbitrary-axis capture preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one reusable capture across the second given axis; vertex coordinates are scaled/copied and heights projected once.
- Shape construction: Inapplicable; existing indexed mesh is captured, not rebuilt; a section frame origin is placed at the projected floor.
- Spatial queries: The capture computes floor/crown from referenced vertices and builds a lazy triangle index for repeated cuts; owner selection builds a mask lazily per view.
- Coupling: Axes (including a fast vertical Y case), owner charts, include predicate and mesh buffers are coupled into heights/frame/masks; a selected view includes only triangles whose three owners pass.
- Numerical decisions: Binary64 projection `x*nx+y*ny+z*nz` (with sign-preserving vertical fast path) and metre-to-millimetre scaling.
- Approximation: No approximation; exact projection of supplied vertices onto the chosen axis.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned capture owns copied positions/heights/indices and shares its lazy triangle index across repeated cuts; no global/hidden cache exists.
- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshExtract.ts#AutoMovieGeometryMeshExtract.outline

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`outline` forwards a millimetre mesh, frame, stations, axis and options to `prepareOutline(mesh, frame, axis)(stations, options)`, returning one section per station. It owns shared mesh plane-section outlining in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests sections at supplied stations; an empty station list returns `[]` without preparation, otherwise heights and (for multiple stations) the triangle index are built.
- Shape construction: Each triangle crossing contributes one exact segment; segments chain into loops/outer boundaries with requested bridge closure, extremes/directions and artifact flags as documented.
- Spatial queries: Vertex heights are computed once and the triangle index is built lazily by `prepareOutline`'s `sectionReader` when more than one station is requested.
- Coupling: Stations, frame axis/origin, options (directions, jump, bridge) and lazily indexed triangles are coupled per query.
- Numerical decisions: Binary64 plane crossings (`sectionCoordinate`) with the vertex-on-plane half-open rule so crossings occur on zero or two edges.
- Approximation: Exact cross-section of the polygonal mesh; outer boundary bridging is explicit and flagged per `bridge`; no volume claim.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Single-call wrapper; repeated queries should use `prepareOutline` explicitly. No global cache; the transient index lives only for this call.
- satisfied: true

# src/geometry/mesh/AutoMovieGeometryMeshExtract.ts#AutoMovieGeometryMeshExtract.prepareOutline

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareOutline` forwards a fixed mesh, frame and axis to build vertex heights and a section reader closure, returning a query function for repeated stations/options. It owns shared prepared outlining in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests a reusable section reader; mesh heights along the frame axis are computed once per preparation.
- Shape construction: Sections are constructed per query from exact edge crossings over the fixed mesh; no cached result for prior stations is reused.
- Spatial queries: `sectionReader` builds the triangle index lazily on first multi-station or second query and thereafter reuses it for all subsequent queries.
- Coupling: Fixed frame/origin/axis determine stored heights; each query's stations/options affect only its own jump/outer-boundary checks.
- Numerical decisions: Binary64 height projection and plane intersections in `prepareOutline`/`outlineWithHeights`; invalid inputs surface through shared frame/mesh checks.
- Approximation: Exact sections of the fixed polygonal mesh; bridging/directions explicit per query.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Heights are computed once per preparation and the triangle index is lazily retained in `sectionReader` across queries; no global cache exists and mesh/frame must stay fixed while using the reader.
- satisfied: true
