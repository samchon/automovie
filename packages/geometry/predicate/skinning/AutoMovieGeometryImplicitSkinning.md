# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.fitRegion

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`fitRegion` delegates to `src/internal/implicit-surface/fitImplicitRegion.ts#fitImplicitRegion`, fitting a compactly supported Hermite radial basis field to one region's rest vertices with farthest-point samples and optional culled and closed segment-end joints. It serves every region shape and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the region field coefficients and support radius, or null for too few vertices or singular fit, are produced.
- Shape construction: Samples are chosen by farthest-point sampling over the supplied region vertices; segment-end joint samples are added according to join flags and cut.
- Spatial queries: Farthest-point selection compares squared distances within the given vertex subset only.
- Coupling: Sample selection, normal constraints and exponential kernel fitting are coupled in one linear solve so the field fits the supplied positions and normals.
- Numerical decisions: The linear system is solved in binary64 with singularity detection; a singular system returns null.
- Approximation: The field is a smooth Hermite radial approximation of the discrete skin region with the documented sample count and support.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The call uses only the supplied arrays and returns a plain field record with no retained cache; repeated equal inputs give the same fit.

- satisfied: true

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.measureRegion

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`measureRegion` delegates to `src/internal/implicit-surface/measureImplicitRegion.ts#measureImplicitRegion`, following the field gradient from each requested vertex to a zero and returning the greatest estimated offset or Infinity on a failed walk. It serves any fitted region and computes no mass or volume.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the greatest estimated distance from the listed vertices to the field's zero set is produced.
- Shape construction: No shape is constructed; the fitted field is evaluated at walked points.
- Spatial queries: Gradient descent walks from each listed vertex toward a zero of the field; no global search is done.
- Coupling: Field gradient and value evaluations are coupled in each step so the walk follows the fitted region.
- Numerical decisions: Newton-like steps use binary64 arithmetic; a failed walk returns Infinity rather than a finite guess.
- Approximation: The value estimates distance at those vertices only and can reach a different zero than the nearest; it does not certify a continuous surface.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The fitted region is read directly per call; no cache is retained and each requested vertex is walked independently.

- satisfied: true

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.prepareContact

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareContact` delegates to `src/internal/implicit-surface/prepareImplicitContact.ts#prepareImplicitContact`, preparing posed contact projection over fitted regions for listed pairs with clearance, returning sparse moved vertices and shifts per pose. It serves every admitted contact input and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only increased-order moved vertices and posed displacements with shortfall are produced.
- Shape construction: Region fields and carriers are read once; posed field bounds and vertex regions derive from the approved input.
- Spatial queries: Posed field bound overlap gates which region pairs and vertices are projected; exact pseudonormal tests use optional indices and rest normals.
- Coupling: Field values at rest, posed carrier poses and clearance are coupled in Newton projection so contact displacements and shortfall share one measure.
- Numerical decisions: Projection uses binary64 Newton steps; face reversal guards reject pushes that would turn a face.
- Approximation: Contact follows the fitted implicit fields; residual shortfall above field deviation is reported and faces whose push is blocked are limited with reported short.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The prepared projection retains region data and optional shared index; each pose call uses the prepared structures without rebuilding fields, and no hidden global cache exists.

- satisfied: true

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.prepareMeshContact

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareMeshContact` delegates to `src/internal/implicit-surface/prepareMeshContact.ts#prepareMeshContact`, preparing the driven surface's strain and contact projection with optional shared region index and morph target skipping. It applies to every admitted mesh and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the shared region preparation and factory for independent pose projections are produced.
- Shape construction: Mesh regions, rest skin map and optional morph deltas are split once per region; no full mesh copy is rebuilt per pose.
- Spatial queries: Per pose, region overlap gates candidate vertices, and field evaluation and face orientation tests use the mesh's triangle connectivity.
- Coupling: Strain projection, morph deltas and contact pass are coupled in one binding so offsets and missing counts describe the same surface.
- Numerical decisions: Inverse skinning solves use least-squares fallback where no exact inverse exists; errors and shortfall are counted in binary64.
- Approximation: Implicit field and region fitting define the contact approximation; shortfall and missed inverse counts make residual error visible.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A supplied `index` is reused across preparations of the same mesh to avoid re-extracting regions and seams; without one, preparation builds its own index once and no module-level cache exists.

- satisfied: true

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.prepareRegionIndex

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareRegionIndex` delegates to `src/internal/implicit-surface/prepareImplicitRegionIndex.ts#prepareImplicitRegionIndex`, preparing pair-independent region queries (rest fields, watertight surfaces, vertex weld and seam geodesics) lazily for one mesh. It serves every admitted region index input and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the shared index exposed by the prepared handle is built, with sub-tables filled lazily on first demand.
- Shape construction: The index reads the supplied rest fields, triangles and vertex weld; no new geometry is created.
- Spatial queries: Region membership, watertightness and seam geodesics are computed by the index over its own mesh connectivity when first queried.
- Coupling: Rest fields and mesh connectivity are coupled in the index so every preparation over the same mesh gets bit-identical queries.
- Numerical decisions: Geodesic and field computations use the shared mesh-field algorithms in binary64.
- Approximation: Lazy fields and region surfaces use their defined fitting laws; the index itself adds no approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The index builds each shared sub-table at most once lazily and reuses it for subsequent preparations; sharing is explicit through the returned index handle, with no hidden cache.

- satisfied: true

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.partitionRange

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`partitionRange` delegates to `src/internal/implicit-surface/partitionImplicitRange.ts#partitionImplicitRange`, partitioning `[0, count)` into balanced contiguous half-open slices under maximum range and minimum grain limits. It handles every admitted integer input and computes no geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the ordered contiguous work ranges are produced.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed; ranges partition the integer index interval.
- Coupling: Count, maximum ranges and minimum grain are coupled so slice sizes balance while respecting both limits.
- Numerical decisions: Inputs round down to integers with a minimum of one; ranges remain half-open and contiguous.
- Approximation: No approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function is a direct integer computation with no retained state or cache.

- satisfied: true

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.bakeInBetweens

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`bakeInBetweens` delegates to `src/internal/implicit-surface/bakeImplicitInBetweens.ts#bakeImplicitInBetweens`, adaptively choosing in-between angles so linear interpolation between kept sparse displacements stays within tolerance at quarter points and midpoints, up to the sample limit. It serves every admitted in-between spec and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only kept angle samples with sparse displacements and missed errors are produced.
- Shape construction: No mesh shape is built; sample displacements are computed through the supplied sampling callback and sparse support union.
- Spatial queries: No spatial query is performed; interpolation error is checked at defined interior angles between kept samples.
- Coupling: The sample callback, batch mapping and optional speed bound are coupled to interval splitting so decisions use the actual returned displacements.
- Numerical decisions: Interval error compares sparse vertex shifts in binary64 at the specified evaluation angles; the limit keeps both ends.
- Approximation: Linear interpolation between kept samples is the intended representation; tolerance failures are reported in `missed` at the first sample when the limit stops refinement, and unread angles remain unproven when only estimated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each invocation builds its own kept sample list and reuse is through optional `batchMap`; no cross-call cache or global state is kept.

- satisfied: true

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.bakeInBetweensBatch

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`bakeInBetweensBatch` delegates to `src/internal/implicit-surface/bakeImplicitInBetweensBatch.ts#bakeImplicitInBetweensBatch`, baking independent angle domains in lockstep waves and passing ready angle requests to one evaluator per wave. It handles any list of admitted specs and computes no physical property.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only per-spec sample arrays with sparse displacements and missed limits are produced.
- Shape construction: No shape is constructed; displacements come from the caller's wave evaluator in request order.
- Spatial queries: No spatial query is performed; each spec's domain is refined independently for interpolation error.
- Coupling: Specs share only wave scheduling; the evaluator receives requests grouped by wave and must return one displacement per request in order.
- Numerical decisions: Same tolerance and limit rules as `bakeInBetweens` apply per spec; ordering of wave requests is preserved deterministically.
- Approximation: Linear interpolation between kept samples is bounded by the same tolerance reporting; unproven spans state their missed error as in single baking.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The batch scheduler retains only per-call wave state and returns fresh sample arrays; no module-level cache is used.

- satisfied: true

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.IMeshContact.instantiate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IMeshContact.instantiate` declares binding a mutable projection workspace to one instance for preparing sparse displacements; it is implemented by `src/internal/implicit-surface/prepareMeshContact.ts#prepareMeshContact` and returns a `IProjectMeshContact` closure. It is a skin-contact geometry operation and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only a fresh projection closure holding per-instance workspace is produced.
- Shape construction: The instance reuses the mesh and rest regions prepared by `prepareMeshContact` rather than rebuilding them per pose.
- Spatial queries: Each instantiated projection evaluates overlap, region fields and face orientation on the supplied posed bones and weights.
- Coupling: Region preparation, strain and contact passes are coupled in the projection so sparse displacements report combined shortfall.
- Numerical decisions: Each pose's projection uses binary64 field and skinning arithmetic; supplied `corrected` offsets avoid re-running correctives.
- Approximation: Projection uses the prepared implicit fields with reported missed strain/contact residue as documented.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each instance gets its own mutable workspace clipped to one call sequence, while the shared region preparation is reused; no hidden global cache is created.

- satisfied: true

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.IMeshContact.instantiatePositions

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IMeshContact.instantiatePositions` declares binding a full posed-surface reader for CPU clients, implemented by `src/internal/implicit-surface/prepareMeshContact.ts#prepareMeshContact` as an `IMeshPlacement`. It covers posed positions and optional Jacobians for any admitted mesh and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only a full-surface placement reader writing caller buffers is produced.
- Shape construction: The reader reuses the prepared mesh, regions and skin data instead of rebuilding them.
- Spatial queries: Each pose call skins and projects the complete mesh into the supplied position (and optional Jacobian) buffers.
- Coupling: Skinning, driven/resolved weights, expressions and contact are coupled in `project` so the written surface reflects the complete driven result.
- Numerical decisions: Surface evaluation uses binary64 skinning and implicit projection; missed residues are returned from the methods.
- Approximation: Placement follows the prepared implicit fields and reported miss values; no hidden smoothing is added.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The placement reader reuses the shared prepared region data and writes into caller-owned buffers, retaining only per-instance mutable state; no global cache exists.

- satisfied: true

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.IMeshPlacement.skin

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IMeshPlacement.skin` declares sampling the same skin before strain and contact for a fitting control, implemented by `src/internal/implicit-surface/prepareMeshContact.ts#prepareMeshContact`. It returns the corrective miss or undefined when all correctives are met and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the pre-contact posed positions in the caller buffer and the corrective miss are produced.
- Shape construction: The skin is evaluated into the supplied XYZ buffer without constructing a new mesh object.
- Spatial queries: No spatial query is performed beyond per-vertex skinning and corrective evaluation on the prepared mesh.
- Coupling: Posed bones, weights and correctives are coupled in the placement so the miss record corresponds to the written surface.
- Numerical decisions: Positions and corrective measures use binary64 skinning arithmetic; the documented miss reports what is not met.
- Approximation: The output is the admitted skinning sample without contact projection; correctives follow their fitted law.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Repeated calls reuse the prepared rest data and region workspace and overwrite the caller's buffer; no re-preparation or hidden cache occurs per call.

- satisfied: true

# src/skinning/AutoMovieGeometryImplicitSkinning.ts#AutoMovieGeometryImplicitSkinning.IMeshPlacement.project

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IMeshPlacement.project` declares reconstructing the driven surface, adding expressions and projecting contact, implemented by `src/internal/implicit-surface/prepareMeshContact.ts#prepareMeshContact`. It writes driven positions and optional Jacobians and reports strain, contact and corrective misses; it computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the reconstructed driven surface positions, optional linear parts and combined miss record are produced.
- Shape construction: The surface is updated in place in the caller's buffer from the prepared rest mesh and correctives.
- Spatial queries: Field overlap and face orientation tests project only affected vertices on the prepared mesh connectivity.
- Coupling: Driven and resolved weights couple expression deltas to contact projection so the final surface and reported misses describe the same pose.
- Numerical decisions: Skinning, expression addition and contact use binary64; face-reversal guards limit pushes and report residual short.
- Approximation: Contact uses the fitted implicit fields; residual strain, contact and corrective errors are returned in `missed` rather than suppressed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Repeated calls reuse the prepared rest data, region fields and workspace while overwriting caller buffers; no hidden cache is retained across preparations.

- satisfied: true
