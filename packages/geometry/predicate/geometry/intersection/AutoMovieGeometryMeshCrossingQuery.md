# src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts#AutoMovieGeometryMeshCrossingQuery.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepare` copies the target mesh's positions/indices and builds its search hierarchy once through `src/internal/mesh-crossing/prepareMeshCrossingGeometry.ts#prepareMeshCrossingGeometry`. It owns the shared mesh-crossing target preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests an immutable prepared target query; triangle buffers are copied and the hierarchy/cell index is built once.
- Shape construction: Inapplicable to geometry production; the target's triangles become source-indexed snapshot records, with malformed buffers throwing.
- Spatial queries: The target hierarchy is built from the mesh's triangle bounds for later candidate pruning; construction visits each triangle once.
- Coupling: Positions, source indices and hierarchy are coupled into one `IMeshCrossingSnapshot` inherited by the query.
- Numerical decisions: Triangle bounds use binary64 positions from the admitted mesh; malformed buffer shapes throw.
- Approximation: Exact snapshot copy; no simplification or approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The prepared snapshot is immutable and explicitly owned by the returned `AutoMovieGeometryMeshCrossingQuery`, reused by repeated `measure`/`crosses` calls; later target buffer edits cannot change it. No global cache is used.
- satisfied: true

# src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts#AutoMovieGeometryMeshCrossingQuery.prepareSelf

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepareSelf` forwards the mesh and optional physical-vertex observer to `src/internal/mesh-crossing/prepareMeshSelfContact.ts#prepareMeshSelfContact`, returning a measurement callback for posed positions of the same topology. It owns shared self-crossing preparation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one reusable self-measurement callback; topology/physical IDs are resolved and the search hierarchy built once over rest positions.
- Shape construction: Inapplicable; the bound mesh topology and positions are indexed without creating new surface shapes; physical-vertex neighbours are excluded by construction.
- Spatial queries: One hierarchy is built over rest positions, and each posed measurement refits it to the posed positions instead of rebuilding; candidate pairs are pruned by the hierarchy.
- Coupling: Topology, physical vertex/position welding and observer output are coupled at preparation; posed positions refit bounds while preserving triangle ordinals.
- Numerical decisions: Strict crossing decisions use the shared exact-sign predicate and rounding-based coplanarity; within `margin` facing pairs report least distance; right-angle faces near rounding may be reported or not as documented.
- Approximation: Facing-pair margin reporting is explicit; strict crossings are decided by the exact predicate, with traversal-order and stop-at-first semantics preserved.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The hierarchy is built once and refit in place across posed measurements; where compatible, successive complete measurements can retain unchanged triangle pairs when margin/tolerance/rounding agree. Each result owns its witnesses, and streaming/first-hit requests follow original traversal rather than retaining cached hits.
- satisfied: true

# src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts#AutoMovieGeometryMeshCrossingQuery.measure

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
Static `measure` prepares the target with `AutoMovieGeometryMeshCrossingQuery.prepare(second)` and delegates to the instance `measure`, returning crossings in the documented order. It owns the one-shot pair measurement in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests crossings between two meshes; the target is snapshotted/hierarchized once and the subject is tested against it once.
- Shape construction: Inapplicable; no new surface shapes are built, only triangle crossings between existing meshes.
- Spatial queries: Target hierarchy and candidate cell ordering prune subject-target candidate pairs; traversal order is documented by shared barycentric grid cell and target ordinal.
- Coupling: The target snapshot/hierarchy and the subject mesh/admission are coupled through `measureMeshCrossings`; options control pair population, tolerance and classifier.
- Numerical decisions: Exact predicates decide strict piercing/coplanar signs, with rounding consistency for coplanarity; malformed buffers or out-of-range tolerance throw.
- Approximation: Results describe strict surface intersections only, with no penetration/containment claim; contact tolerance is explicit and no unproved approximation is returned.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
This one-shot call prepares the target snapshot once for the single query and discards it; repeated pair queries should use `prepare` explicitly. No global cache is involved.
- satisfied: true

# src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts#AutoMovieGeometryMeshCrossingQuery.prototype.measure

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
Instance `measure` forwards the subject mesh/snapshot and options to `src/internal/mesh-crossing/measureMeshCrossings.ts#measureMeshCrossings`, lazily building the ordered cell size via `measureMeshCrossingCell.ts` and returning crossing witnesses. It owns repeated target queries in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests crossings for a subject; the prepared target hierarchy is reused, and candidate cell size is computed only on the first ordered read.
- Shape construction: Inapplicable; no geometry is constructed beyond witness records.
- Spatial queries: Target hierarchy pruning plus shared mean-extent grid-cell ordering limit triangle comparisons; `allPairs` controls whether all witnesses or one preferred witness per subject triangle is returned.
- Coupling: Subject snapshot (when supplied) replaces indexing, and target hierarchy/cell ordering and options are coupled in `measureMeshCrossings`.
- Numerical decisions: Exact crossing signs and rounding-consistent coplanarity; contact tolerance validation is shared with the pair predicate.
- Approximation: Strict crossing only; coplanar overlap preferred over transverse by default only as documented; witness records lie on the surfaces by construction.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The instance retains the immutable target snapshot/hierarchy across calls and caches the cell size in its own field after first ordered use (`this.cell ??=`). The cache is scoped to the explicit query instance and is derived only from its fixed snapshot; no global or input-attached cache exists.
- satisfied: true

# src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts#AutoMovieGeometryMeshCrossingQuery.prototype.crosses

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
Instance `crosses` forwards the subject and options to `src/internal/mesh-crossing/measureMeshCrossings.ts#measureMeshCrossings` in stop-at-first mode, computing the ordered cell only when a point classifier is supplied. It owns the existence check in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only whether a strict crossing exists is requested; stop-at-first allows early termination.
- Shape construction: Inapplicable; no shape constructed.
- Spatial queries: Uses the prepared target hierarchy; cell ordering is built only when `acceptTransversePoint` can observe candidate order, avoiding unnecessary order work.
- Coupling: The classifier option couples candidate ordering to the search; `allPairs` is ignored for existence as documented.
- Numerical decisions: Same strict-crossing exact predicate and tolerance admission as `measure`.
- Approximation: Existence answer is exact for the stated strict crossing rule; no approximation beyond documented contact tolerance.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Reuses the instance's prepared snapshot/hierarchy and lazily computed cell across calls; no global or input-attached cache.
- satisfied: true

# src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts#AutoMovieGeometryMeshCrossingQuery.prototype.withPositions

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`withPositions` forwards the target snapshot and new positions to `src/internal/mesh-crossing/replaceMeshCrossingPositions.ts#replaceMeshCrossingPositions`, returning a separate refit query snapshot with retained triangle ordinals. It owns position-only target updates in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests a new query snapshot for updated positions; bounds/hierarchy are refit for every triangle while index layout is retained.
- Shape construction: No topology change is allowed; only positions update, preserving triangle ordinals including zero/nonzero area changes.
- Spatial queries: The search hierarchy is refitted from new positions and cell size recomputed; previous snapshot remains usable.
- Coupling: Position scalar count and layout are coupled to the original snapshot; mismatched count throws, and old bounds are not reused for the new positions.
- Numerical decisions: Finite coordinate admission and binary64 bounds; malformed positions throw.
- Approximation: Exact positional replacement; no geometric approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The previous snapshot remains valid while the returned separate snapshot owns its refit hierarchy; no global or shared mutable cache exists.
- satisfied: true
