# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareBoneRotation

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareBoneRotation` delegates to `src/internal/skinning/prepareBoneRotation.ts#prepareBoneRotation`, reading world rotations from one unchanged posed bone list with hint-index fast path and first-occurrence indexing on misses. It serves every posed skeleton and computes no volume, mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only rotation lookup by bone name and hint index is prepared.
- Shape construction: No shape is constructed; the posed bone list is indexed lazily on first miss.
- Spatial queries: No spatial query is performed; lookup is by name and ordinal hint.
- Coupling: The first-occurrence index and matching-hint check are coupled so later misses reuse one index.
- Numerical decisions: Returned quaternions are the posed values unchanged; no normalization or tolerance is applied.
- Approximation: No approximation is used; absent names throw.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The index map is built at most once per prepared reader and reused across lookup calls; no module-level cache exists.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinMesh

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSkinMesh` delegates to `src/internal/skinning/prepareSkinMesh.ts#prepareSkinMesh`, preparing admitted mesh vertices, skin weights and rest links for linear blend skinning by posed links with optional morph weights. It handles every admitted mesh/rig and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the posed vertex position array for the supplied mesh is produced.
- Shape construction: Rest points are copied and skin influences validated once at preparation; each pose evaluates blended transforms per vertex.
- Spatial queries: No spatial query is performed; only the mesh's own vertices and links are read.
- Coupling: Rest positions, joint weights and bone transforms are coupled in the returned evaluator so posed positions match the mesh's skin data.
- Numerical decisions: Vertex positions blend in binary64 then pack to the mesh position representation; morph weights are added as specified.
- Approximation: Linear blend skinning is the admitted model law; no fitting or tolerance approximation is added beyond that model.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The mesh and rest links are read once during preparation and the returned evaluator reuses the prepared weights and rest points across poses without rebuilding; no hidden cache is used.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinMeshInto

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSkinMeshInto` delegates to `src/internal/skinning/prepareSkinMeshInto.ts#prepareSkinMeshInto`, preparing a zero-allocation evaluator that writes posed positions into a caller-owned buffer, supports vertex subsets, optional corrective offsets and an optional Jacobian buffer. It handles every admitted mesh and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the requested vertex positions and, when requested, the first k vertex Jacobians are written.
- Shape construction: Rest points and weights are prepared once; per-pose output writes directly into the caller's buffers without intermediate allocation.
- Spatial queries: No spatial query is performed; subset indices write only listed source vertices.
- Coupling: Fold correctives, subset selection and Jacobian rows are coupled in the same evaluator so outputs and matrices share the pose decomposition.
- Numerical decisions: Positions and 3x3 Jacobians are computed in binary64; partial or excess rows raise RangeError before either output is written.
- Approximation: Skinning follows the admitted linear-blend model and fold correctives; no additional approximation is introduced.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Preparation reads mesh and rest links once and reuses them across pose calls; correctives are recomputed only when a fold is worked as documented, and no hidden cache exists.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinFoldTopology

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSkinFoldTopology` delegates to `src/internal/skinning/prepareSkinFoldTopology.ts#prepareSkinFoldTopology`, building read-only seam groups and ordered neighbors over the immutable rest surface for repeated fold passes. It handles every admitted mesh and computes no mass or volume.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only fold topology groups and neighbor orders are prepared.
- Shape construction: Rest positions, indices and physical vertices are grouped once; no posed geometry is built.
- Spatial queries: Topology uses the mesh's own connectivity and physical vertex grouping without external spatial search.
- Coupling: Seam grouping and ordered neighbors are coupled so fold evaluators agree on which vertices share a place.
- Numerical decisions: Physical source identity is read directly from the mesh attributes; positions are not retuned.
- Approximation: No geometric approximation is used; topology follows the provided indices and physical vertex table.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned topology is immutable and reused by several fold passes without rebuilding; no global cache is introduced.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareFoldOffsets

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareFoldOffsets` delegates to `src/internal/skinning/prepareFoldOffsets.ts#prepareFoldOffsets`, preparing the skin's fold offsets and a writable group table sharing points with another pass, using rest links and optional shared topology. It covers every skinned mesh with correctives and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the writable group table and fold-offset evaluator with shortfall are produced.
- Shape construction: Rest shape, physical sources and correctives are joined into fold groups once; no new mesh is constructed.
- Spatial queries: Fold groups join vertices by physical source or exact rest position as documented, without global spatial search.
- Coupling: Shared topology and rest links are coupled so the evaluator and group table index the same seams.
- Numerical decisions: Rest positions and binary64 offsets define grouping and evaluation; changing the table after preparation has no effect.
- Approximation: Fold offsets follow the admitted corrective model; no extra smoothing beyond the fold law is added.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The preparation builds the evaluator and group table once; the evaluator reuses an existing topology when supplied and no hidden cache is used.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinOffsets

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSkinOffsets` delegates to `src/internal/skinning/prepareSkinOffsets.ts#prepareSkinOffsets`, preparing the fairing offsets a pose adds to each rest vertex for skins with correctives. It serves meshes with folds and computes no mass or volume.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only one pose's fairing offset buffer is produced.
- Shape construction: Fold topology and rest points are prepared once; each pose writes displacements into the evaluator's buffer.
- Spatial queries: Vertex-local fold fairing uses prepared fold neighbors, not a global spatial query.
- Coupling: Rest links, topology and corrective formulation are coupled so offsets are zero at rest and match the fold model.
- Numerical decisions: Offsets are binary64 displacements; away from folds they are exactly zero.
- Approximation: Offsets are the admitted fold fairing, with no additional smoothing or fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Preparation shares an existing topology when provided and reuses prepared rest data across poses; the returned buffer is valid until the next pose call and no hidden cache exists.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinNormals

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSkinNormals` delegates to `src/internal/skinning/prepareSkinNormals.ts#prepareSkinNormals`, preparing normal additions for folded skins by comparing posed normals with and without folds and carrying the difference through the blend. It applies to any relevant vertex list on a skinned rest mesh and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only normal additions for the listed vertices and the greatest normal shortfall are produced.
- Shape construction: Rest normals and face connectivity are read once; per-pose normals derive from posed positions with and without folds.
- Spatial queries: Only the given vertices' incident faces are evaluated locally.
- Coupling: Fold offsets, skin blend and normal read are coupled in the evaluator so the addition matches the displaced surface; copies sharing point and normal receive one addition.
- Numerical decisions: Normal additions are binary64 vectors written into the caller's output; a mesh without normals reads copy by copy.
- Approximation: Normals use central face geometry of the posed surface; the returned greatest shortfall reports where joints flatten the skin.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Rest normals and incident geometry are prepared once and reused across poses; `offsets` from `prepareSkinOffsets` are accepted directly to avoid re-running folds, and no global cache exists.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.resolveSmoothVertices

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`resolveSmoothVertices` delegates to `src/internal/skinning/resolveSmoothVertices.ts#resolveSmoothVertices`, mapping each vertex to the first vertex sharing its position and normal while keeping hard edges and normal-less meshes apart. It serves every admitted mesh and computes no mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the per-vertex group representative array is produced.
- Shape construction: No new geometry is constructed; positions and normals are compared by value.
- Spatial queries: Grouping scans the mesh's own vertices without a spatial index; each vertex maps to the first matching prior group.
- Coupling: Position and normal equality are coupled in one comparison so smooth seams join while hard edges stay split.
- Numerical decisions: Coordinates and normals compare by exact value equality as defined by the helper; no tolerance is introduced here.
- Approximation: No approximation is used; normal-less meshes are copied by index as documented.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call scans its supplied mesh once with a call-local map and no retained cache.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinJacobians

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSkinJacobians` delegates to `src/internal/skinning/prepareSkinJacobians.ts#prepareSkinJacobians`, preparing the linear 3x3 part of skinning for chosen vertices so rest displacements map exactly to posed displacements. It applies to any skinned mesh and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only row-major nine-entry Jacobians for the listed vertices are written into `out`.
- Shape construction: Skin weights and rest links are prepared once; per pose each vertex's blended skinning transform yields its affine matrix.
- Spatial queries: No spatial query is performed; only the requested vertex entries are evaluated.
- Coupling: Weighted bone transforms are coupled across the vertex in one matrix so the Jacobian matches `prepareSkinMeshInto` skinning.
- Numerical decisions: Matrices are computed in binary64; weights are normalized as the skin admission requires.
- Approximation: Because skinning is affine in rest position for fixed weights, the Jacobian is exact for the admitted model.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Mesh skin data is prepared once and reused for all pose reads; the evaluator writes at requested offsets without reallocating per vertex, and no hidden cache exists.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareHanging

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareHanging` delegates to `src/internal/skinning/prepareSkinHanging.ts#prepareSkinHanging`, preparing attachment of rigid meshes to a skin so each vertex inherits weights of the nearest skin place and keeps its offset, with an optional stance. It covers every admitted skin and hanging mesh and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the hanging mesh copy and its weights, plus shortfall, are produced.
- Shape construction: The skin at rest and its surface places are prepared once; each hanging mesh copies its rest geometry with assigned weights.
- Spatial queries: Nearest skin places are found from rest positions for each hanging vertex without global search beyond the prepared skin places.
- Coupling: Skin places, rest positions and optional stance couple weight assignment and offset so targets and correctives do not leak into the hung mesh.
- Numerical decisions: Distances and weights use binary64 skin-space arithmetic; the returned `short` reports compression shortfall from stance.
- Approximation: Nearest-place weight transfer is the documented binding model; shortfall is reported rather than hidden.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The skin and optional stance are prepared once and reused for every supplied hanging mesh; the returned reader retains prepared skin places and no global cache exists.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinSlopes

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSkinSlopes` delegates to `src/internal/skinning/prepareSkinSlopes.ts#prepareSkinSlopes`, preparing how skin weights vary along the surface at rest, or returning undefined when no weight changes. It serves every admitted skinned mesh and computes no mass or volume.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the slope layout of changing weights or out-of-range `undefined` is produced.
- Shape construction: No new mesh; triangles and weight attributes are read from the rest mesh.
- Spatial queries: Variation is derived from rest vertices sharing physical positions and face connectivity.
- Coupling: Weights, rest normals and physical vertices are coupled so normal blending can follow the posed surface.
- Numerical decisions: Weight differences are computed in binary64 from the stored skin attributes; a constant-weight mesh avoids allocation.
- Approximation: Slopes approximate the discrete weight field along the mesh surface as defined by the helper.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The layout is prepared once per call from the rest mesh and returned for reuse by a draw's normal evaluation; no hidden cache is kept.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinHold

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSkinHold` delegates to `src/internal/skinning/prepareSkinHold.ts#prepareSkinHold`, preparing an evaluator that brings posed vertices back to lie no farther from their bones than at rest, with an optional mixing rule. It serves mesh-shape preparation on any skinned mesh and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only per-pose hold displacements and the greatest shortfall are produced.
- Shape construction: Rest bone segments, skin weights and neighbor structure are prepared once; no new mesh is constructed.
- Spatial queries: Each vertex's bone-distance excess is evaluated locally against its influencing bones; no global search occurs.
- Coupling: Bone transforms, rest links and rule mixing are coupled so returned displacements bring points toward their rest distance.
- Numerical decisions: Displacements are binary64 meters; the returned value reports where joints compress the skin nearly flat.
- Approximation: The evaluator returns a correction below the exact bound where joint collapse limits it and reports the remaining shortfall.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Rest bones, skin and optional rule are read once during preparation and reused by every pose call; no hidden cache is kept.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareRestSphere

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareRestSphere` delegates to `src/internal/skinning/prepareRestSphere.ts#prepareRestSphere`, computing the AABB-centred bounding sphere of packed rest positions for a given vertex count. It handles every admitted position array and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the centre and radius of the rest bounding sphere are produced.
- Shape construction: AABB and radius derive directly from the packed coordinates in one scan.
- Spatial queries: No spatial query beyond scanning the supplied vertices for minima/maxima and maximum distance.
- Coupling: AABB centre and enclosing radius are coupled so the sphere contains every rest vertex.
- Numerical decisions: Extrema and distances use binary64 arithmetic with scale-safe evaluation where needed.
- Approximation: The AABB-centred sphere is a conservative bound rather than a minimal enclosing sphere, as documented by the function name and contract.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call scans the supplied array once and returns a plain record without cache or state.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.createSkinEnvelopeWorkspace

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`createSkinEnvelopeWorkspace` delegates to `src/internal/skinning/createSkinEnvelopeWorkspace.ts#createSkinEnvelopeWorkspace`, allocating a caller-owned reusable scratch workspace for pose-envelope computation with optional initial joint count. It covers every admitted joint capacity and computes no volume, mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the scratch arrays needed for envelope computation are allocated.
- Shape construction: No geometry is constructed; typed arrays sized for joints are allocated once.
- Spatial queries: No spatial query is performed until `computePoseEnvelope` uses the workspace.
- Coupling: Workspace capacity is coupled to the envelope evaluator that consumes its buffers.
- Numerical decisions: Array sizes derive from the requested joint count with integer bounds checking.
- Approximation: No approximation is involved in allocation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The workspace is explicitly caller-owned and returned for reuse across pose edits; no module-level cache or hidden state is created, and existing buffers are retained when capacity suffices.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.computePoseEnvelope

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`computePoseEnvelope` delegates to `src/internal/skinning/computePoseEnvelope.ts#computePoseEnvelope`, computing the posed joint-only culling sphere from packed rest positions and bone palettes using a caller-owned workspace. It returns null when no joints are used and covers linear and dual-quaternion palette methods; no mass or inertia is calculated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the posed centre, radius and envelope data needed for culling are produced.
- Shape construction: Rest positions and palette transforms are read once per call; no new mesh is built.
- Spatial queries: Each rest vertex is exercised against its influencing joints, using workspace buffers to avoid allocation; unrelated joints are not touched.
- Coupling: Palette method, joint influences and rest points are coupled so dual-quaternion blending can return infinite radius when blending cancels or rounds.
- Numerical decisions: Radius uses binary64/typed arithmetic; the infinite-radius condition documents where the bound cannot be certified.
- Approximation: The joint-only sphere is a conservative culling bound, not an exact posed surface bound, and the reported radius states that limitation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The caller-owned workspace is reused across pose edits without reallocating its capacity, and the evaluator reads the palette and rest data it is given; no hidden cache exists.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.weighBones

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`weighBones` delegates to `src/internal/model-skin/meshBoneHeat.ts#meshBoneHeat`, computing per-vertex bone heat weights for a surface and bones with optional known holds, joint thickness limits and an optional prebuilt ray caster. It serves any body and bone set and computes no volume, mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only bone influence weights for the mesh vertices are produced.
- Shape construction: The mesh and bone segments are read for heat visibility; a supplied ray caster reuses an existing BVH instead of building another.
- Spatial queries: Visibility between surface points and bones is tested by mesh ray queries over the prepared caster; `holdMore` derives extra holds after the first solution.
- Coupling: Joint thickness and growth bounds couple the heat diffusion support to skeleton joints; original holds prevail over derived holds.
- Numerical decisions: Heat weights solve a positive-definite linear system with clamped nonnegative weights normalized per vertex; exact ray tests decide visibility.
- Approximation: Bone heat weights are the discrete smooth solution with the documented joint width limits; no additional smoothing is added.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The optional supplied ray caster avoids rebuilding the mesh BVH across preparations over one mesh; within the call the linear solve is performed once and no global cache is retained.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinContact

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSkinContact` delegates to `src/internal/skinning/prepareSkinContact.ts#prepareSkinContact`, preparing pure-geometry implicit skin contact and corrective displacement bindings from a link contact request. It handles every admitted binding and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the skin contact binding reader for the requested link configuration is produced.
- Shape construction: Request region data, rest bones and contact pairs are prepared once without building a new mesh.
- Spatial queries: Contact queries operate on the prepared implicit fields and triangle pseudonormal tests for the supplied request.
- Coupling: Region fields, carriers and contact pairs are coupled in the binding so posed contact displacements match the requested regions.
- Numerical decisions: Field evaluation and Newton contact projection use binary64; shortfall beyond field deviation is reported, not hidden.
- Approximation: Contact projection follows the fitted implicit fields with explicit deviation and shortfall reporting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The binding is prepared once and reusable for pose queries; no global cache exists outside the returned binding.

- satisfied: true
