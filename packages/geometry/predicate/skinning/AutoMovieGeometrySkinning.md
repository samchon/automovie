# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareBoneRotation

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareBoneRotation](../../src/internal/skinning/prepareBoneRotation.ts) reads the world rotation of a named bone in one pose, at the place where the caller expects it. It throws for a name that the pose lacks. Names come from the caller, and the reader holds no threshold and no name of its own.

The input is one resolved pose, and the result is a rotation that the pose already holds. Solving the pose stays with Kinematics. This static read of a model belongs to Geometry. [prepareSkinFoldGains](../../src/internal/skinning/prepareSkinFoldGains.ts) reads the bones of a fold by it. The refusal names the bone and no purpose of the caller, so it fits any list of bones.

[src/skinning/AutoMovieGeometrySkinning.test.ts#skin readers index rotation misses once and bind one anchor per rigid attachment](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L56) checks the hit, the miss and the refusal. [src/skinning/AutoMovieGeometrySkinning.test.ts#a name that a pose holds twice reads the hinted place, and the first one without a right hint](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L245) checks both rules for a repeated name.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A right hint reads one name and builds nothing. The cited case reads one name for a hit and each of 8 and 16 names once for all misses together. A search for each miss would read a number of names that grows with the square of the count.
- Shape construction: Not applicable. The operation builds no shape.
- Spatial queries: Not applicable. A miss reads a map by name.
- Coupling: Reviewed, nothing to separate. Each name resolves alone.
- Numerical decisions: Not applicable. The stored rotation is returned without a calculation. A right hint wins, and a miss takes the first of equal names, as the definition states.
- Approximation: Not applicable. No number is rounded or fitted.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader belongs to one pose. The first miss builds the map in one pass and later misses read it. [src/internal/skinning/prepareSkinOffsets.test.ts#shuffled folds read each fallback bone name once before the rest pose exits](../../src/internal/skinning/prepareSkinOffsets.test.ts#L256) detects a second pass through the fold evaluator. The definition binds a reader to one unchanged pose, so each pose gets a new reader and no earlier one can go out of date. Nothing outside the reader is kept.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinMesh

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareSkinMesh](../../src/internal/skinning/prepareSkinMesh.ts) returns the posed coordinates of a skinned mesh in a new array for callers that keep the result. It refuses a mesh without a skin over a skeleton. The blend is that of `prepareSkinMeshInto`, and this entry only adds the copy.

The input is a mesh with its rows, the links at rest and a resolved pose. The result is a posed surface. Skinning belongs to Geometry, and how the pose is solved stays with Kinematics. The blend reads the rows and joints that the mesh states, so it serves any skeleton and holds no rule for a part. A caller that owns a buffer or supplies solved offsets uses `prepareSkinMeshInto`, which makes no copy.

[src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#verifies skin mesh, in-place skinning, Jacobians, offsets, normals, bone hold, heat weighting and contact across scales and methods](../../src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#L296) compares it with the writer into a buffer and checks the refusal. The strip on two links that is cited below is another mesh and skeleton.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Every vertex is placed, because the whole surface is asked for. A caller of a part uses the subset of `prepareSkinMeshInto`.
- Shape construction: Vertices keep their order and faces. No face is rebuilt.
- Spatial queries: None.
- Coupling: Targets and fold offsets move the rest points before the blend. Both writers use one [prepareSkinBlend](../../src/internal/skinning/prepareSkinBlend.ts).
- Numerical decisions: The blend runs in binary64 for linear matrices and dual quaternions. [src/internal/skinning/prepareSkinHanging.test.ts#a mesh takes the weights of the skin beneath it and goes along with its joints](../../src/internal/skinning/prepareSkinHanging.test.ts#L40) compares three posed points with their closed positions within 1e-12. Dual quaternions can cancel at a vertex. [prepareSkinBlend](../../src/internal/skinning/prepareSkinBlend.ts) bounds the rounding of their sum by 2^-52 for each influence. Where the sum is no longer than that, the vertex follows its joint with the greatest weight, the first one on a tie. The skin's definition states that rule. [src/internal/skinning/prepareSkinBlend.test.ts#a vertex whose dual quaternions cancel follows its joint with the greatest weight, the first one on a tie](../../src/internal/skinning/prepareSkinBlend.test.ts#L35) compares the points and matrices of two and three cancelling joints with closed places.
- Approximation: None beyond the declared blend. Folds that stay short of their fairing are described under `prepareFoldOffsets`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The evaluator holds the inverse rest frames and influence rows. [src/skinning/AutoMovieGeometrySkinning.test.ts#skin readers reuse topology and weights across pose edits and restored folds](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L96) counts no weight read after preparation and compares alternating poses with a fresh evaluator. Changed rest points, weights or joints need a new preparation. Each call copies its scratch into a new array, so a kept result does not change in a later pose.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinMeshInto

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareSkinMeshInto](../../src/internal/skinning/prepareSkinMeshInto.ts) writes posed coordinates into the caller's buffer. The caller may name a subset, supply the fold offsets of the pose and ask for derivatives of a prefix. [prepareBodyTargetPoser](../../../human/src/internal/body-correctives/prepareBodyTargetPoser.ts) and [dressModelSkins](../../src/internal/skin-keys/dressModelSkins.ts) use it, the one for a body and the other for layers of cloth. It blends the rows that the mesh states and names no part. A mesh with folds and no supplied offsets gets them from [prepareSkinOffsets](../../src/internal/skinning/prepareSkinOffsets.ts), with the limit that is answered there. The blend itself holds none.

[src/internal/skinning/prepareSkinJacobians.test.ts#the public skin writer rejects partial or excess derivative rows before writing](../../src/internal/skinning/prepareSkinJacobians.test.ts#L100) detects a write before a refusal and a write outside the subset. A short position buffer is refused in [src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#verifies skin mesh, in-place skinning, Jacobians, offsets, normals, bone hold, heat weighting and contact across scales and methods](../../src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#L296).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the subset is placed, and an empty one resolves no joint. Supplied offsets are not calculated again. Where the skin has correctives, [prepareSkinBlend](../../src/internal/skinning/prepareSkinBlend.ts) asks their offsets for the subset alone, and [prepareSkinFolds](../../src/internal/skinning/prepareSkinFolds.ts) walks the Jacobi passes back from those vertices, so it smooths only the vertices that they depend on. Offsets found for a subset are not kept for the pose. Derivatives are written only into a supplied buffer.
- Shape construction: Coordinates are written at their source places. No face is rebuilt.
- Spatial queries: None.
- Coupling: One blend carries positions and derivatives. The generated cases "the public linear writer shares the requested prefix and recovers after a bad pose" and its dual-quaternion pair in [prepareSkinJacobians.test.ts](../../src/internal/skinning/prepareSkinJacobians.test.ts#L67) compare both with separate evaluators and count the rotations read.
- Numerical decisions: The same cases compare a subset, supplied offsets and a target with a fresh evaluator. [prepareMorphedPositionsBuffer](../../src/internal/skinning/prepareMorphedPositionsBuffer.ts) copies the rest points when it is prepared, but the fairing of folds reads the rest array of the mesh at the first pose that works a fold. So the output buffer may be that rest array only for a skin without folds, as the definition states. [src/skinning/AutoMovieGeometrySkinning.test.ts#a skin without folds may be written over its own rest points](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L216) compares three such poses of both blends with a fresh evaluator. Cancelled dual quaternions follow the rule stated under `prepareSkinMesh`.
- Approximation: None beyond the declared blend. A caller that needs the distance by which folds stay short reads it from `prepareFoldOffsets` and hands in its offsets.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The evaluator holds the rest frames and influence rows, and the caller holds the buffers. The cited generated cases throw on an incomplete pose and then return the results of a fresh evaluator. [src/skinning/AutoMovieGeometrySkinning.test.ts#skin readers reuse topology and weights across pose edits and restored folds](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L96) counts no weight read after preparation, returns to both of its poses and compares each surface with a fresh evaluator. Changed rest data needs a new preparation.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareFoldOffsets

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareFoldOffsets](../../src/internal/skinning/prepareFoldOffsets.ts) gives the fairing of a skin's folds as rest displacements, together with the groups of vertices that share a point. [prepareSwingTargets](../../../human/src/internal/body-correctives/prepareSwingTargets.ts) hands in the fold graph of the whole skin and reads the displacements. [prepareSkinOffsets](../../src/internal/skinning/prepareSkinOffsets.ts) reads the displacements for any skin with folds. The folds, their onset, reach and passes are declared by the mesh, so no body part is known here. The groups let another pass over the same skin join the same points. They are copied only when they are read.

[src/internal/skinning/prepareSkinOffsets.test.ts#separate folds follow their own triangles on indexed and expanded skins](../../src/internal/skinning/prepareSkinOffsets.test.ts#L498) detects a fold joined across separate points and an edit of the returned groups that reaches the evaluator.

[restoreSkinOffset](../../src/internal/skinning/restoreSkinOffset.ts) limits how much longer a rest displacement may be than the posed one. A blend halfway across a joint scales its flattest direction by the cosine of half the bend. A drawn rotation may be off by half a degree, so nearer than that to a half turn the lost direction is not known. The limit is the inverse of the scale at that bend, about 229, and every smaller bend is inverted exactly. It follows from the drawn tolerance and the blend alone. [src/internal/skinning/restoreSkinOffset.test.ts#an offset grows by the inverse of the scale until half a degree before the half turn](../../src/internal/skinning/restoreSkinOffset.test.ts#L34) checks it on both sides of that bend.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The graph is built at the first pose that works a fold. A pose below every onset reads the swings alone, through [prepareSkinFoldGains](../../src/internal/skinning/prepareSkinFoldGains.ts). The skins of a model read the same gains for `signals`, so the onset has one law. A read that names vertices works out their displacements alone, smoothing only the vertices that they depend on through the Jacobi passes.
- Shape construction: Displacements of the rest points replace a rebuilt surface.
- Spatial queries: Vertices with a stated source are grouped by it. Others are welded by place.
- Coupling: Each pass moves the active points by their neighbours of the pass before. [src/internal/skinning/prepareSkinContact.test.ts#Schedule only active fold relaxations without changing Jacobi barriers](../../src/internal/skinning/prepareSkinContact.test.ts#L49) repeats a pose with folds of 1 and 12 passes. It compares the evaluator only with itself.
- Numerical decisions: [src/internal/skinning/prepareSkinOffsets.test.ts#each pass takes the posed fold its share towards its neighbours' mean](../../src/internal/skinning/prepareSkinOffsets.test.ts#L300) compares the posed result with the closed share after three passes within 1e-12. [restoreSkinOffset](../../src/internal/skinning/restoreSkinOffset.ts) damps the inverse of a nearly collapsed linear blend and returns the exact distance by which the point then stays short of its posed target. `short` states the greatest one of the last pose. A dual quaternion blend is a rotation and is never damped. [src/internal/skinning/restoreSkinOffset.test.ts#a blend tells how far it stays short only within half a degree of the half turn](../../src/internal/skinning/restoreSkinOffset.test.ts#L59) checks that distance. [src/internal/skinning/prepareSkinOffsets.test.ts#a nearly collapsed blend tells how far its fold stays short, and an ordinary one tells nothing](../../src/internal/skinning/prepareSkinOffsets.test.ts#L373) compares `short` at a bend of 179.9 degrees with the closed distance. It expects zero at 179.4 degrees and at rest.
- Approximation: The fairing is the declared number of passes. It is no solution of a limit, so no residual applies.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The evaluator owns one displacement buffer that is valid until the next pose. [src/internal/skinning/prepareSkinOffsets.test.ts#clears the last active rows without rescanning every possible fold vertex](../../src/internal/skinning/prepareSkinOffsets.test.ts#L271) detects a displacement left from the pose before and a repeated read of the moved list. It compares each of four poses with a fresh evaluator. The fold graph is built once, at the first pose that works a fold. A supplied topology is used only for the same index array and equal groups. [src/internal/skinning/prepareSkinOffsets.test.ts#separate folds follow their own triangles on indexed and expanded skins](../../src/internal/skinning/prepareSkinOffsets.test.ts#L498) hands in the topology of another seam table and gets the result of a fresh preparation. The definition of the topology asks for an immutable rest surface, so an index array edited in place needs a new one.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinOffsets

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareSkinOffsets](../../src/internal/skinning/prepareSkinOffsets.ts) is the evaluator of [prepareFoldOffsets](../../src/internal/skinning/prepareFoldOffsets.ts) alone, for readers that blend the joints themselves. [prepareHumanJawPose](../../../human/src/internal/skin-rig/prepareHumanJawPose.ts) and [prepareHumanMixTargets](../../../human/src/internal/skin-rig/prepareHumanMixTargets.ts) use it, and [prepareSkinEvaluation](../../src/internal/skinning/prepareSkinEvaluation.ts) does for the skin of any model.

[src/internal/skinning/prepareSkinOffsets.test.ts#the fairing sets in with the bend to its side and ignores a twist](../../src/internal/skinning/prepareSkinOffsets.test.ts#L317) detects a displacement at rest, below the onset or under a twist.

The limit of [restoreSkinOffset](../../src/internal/skinning/restoreSkinOffset.ts) applies to these displacements too. It is derived under `prepareFoldOffsets`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The groups are copied only when a caller reads them, which this entry never does. No vertex is skinned outside the active folds and their neighbours.
- Shape construction: The answer is a displacement for each vertex, without a surface.
- Spatial queries: None after the vertices are grouped.
- Coupling: Where folds overlap, each pass takes the greatest share among the folds that have passes left, by [pickWorkingFold](../../src/internal/skinning/pickWorkingFold.ts). [src/internal/skinning/prepareSkinOffsets.test.ts#the bone turned furthest works a fold, and each pass takes the larger share of the folds with passes left](../../src/internal/skinning/prepareSkinOffsets.test.ts#L328) compares two overlapping folds with the closed product of their shares.
- Numerical decisions: The share is a smooth step of the bend and of the place in the fold. [src/internal/skinning/prepareSkinOffsets.test.ts#the share is whole up to the plateau and falls smoothly behind it](../../src/internal/skinning/prepareSkinOffsets.test.ts#L309) compares two places with their closed shares. The share of a pass is the greatest of continuous shares, so it stays continuous where two folds change places. [src/internal/skinning/prepareSkinOffsets.test.ts#two folds with other passes change places in a pose without a jump](../../src/internal/skinning/prepareSkinOffsets.test.ts#L345) compares both sides of that bend with closed shares, in both orders of the folds. The number of passes of a fold is fixed, and a fold sets in with a share of zero.
- Approximation: The declared fairing alone. This entry returns displacements without the distance they stay short, and its definition names `prepareFoldOffsets` for it. That distance is zero for both Human readers, whose skins blend by dual quaternions.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[src/internal/skinning/prepareSkinOffsets.test.ts#reuses precomputed fold topology across ordinary and wider folds without rescanning indices, skips sweeps on inactive poses, and matches under shuffled bones](../../src/internal/skinning/prepareSkinOffsets.test.ts#L414) shares one topology between two fold widths and compares both with fresh evaluators. The generated cases "linear prepares folds once and evaluates only poses needing displacements" and its dual-quaternion pair in [prepareSkinOffsets.test.ts](../../src/internal/skinning/prepareSkinOffsets.test.ts#L191) count one build across poses. [src/internal/skinning/prepareSkinOffsets.test.ts#clears the last active rows without rescanning every possible fold vertex](../../src/internal/skinning/prepareSkinOffsets.test.ts#L271) bends, turns the other way, rests and bends again, and compares each answer with a fresh evaluator. The returned buffer is valid until the next pose, as the definition states. A changed mesh or rest needs a new preparation.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinNormals

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareSkinNormals](../../src/internal/skinning/prepareSkinNormals.ts) gives what the displacements of a pose add to the normals of listed vertices, in the frame that a shader turns by its own blend. [prepareSkinSolver](../../src/internal/skin-keys/prepareSkinSolver.ts) uses it. [dressModelSkins](../../src/internal/skin-keys/dressModelSkins.ts) has blended its cloth already and calls the shared part, [prepareSkinNormalChange](../../src/internal/skinning/prepareSkinNormalChange.ts), with that blend.

The generated cases "the joints of linear blending turn it into the change of the normals of the posed surface" and its dual-quaternion pair in [prepareSkinNormals.test.ts](../../src/internal/skinning/prepareSkinNormals.test.ts#L100) blend the additions and compare them with independent face sums within 1e-9. They also detect a write at an unlisted vertex.

The caller names the vertices and gives the displacements. One law serves the correctives of a skin and settled cloth. It turns the additions back through [restoreSkinOffset](../../src/internal/skinning/restoreSkinOffset.ts), whose limit is derived under `prepareFoldOffsets`. The solver alone also states a greatest length, which is the longest addition that its 16-bit steps can store.

The result is a change of the normals of a surface at one pose, which is a property of the shape and belongs to Geometry. The shader that adds it stays with Render. Any skinned mesh and any displacements are accepted, for linear and dual-quaternion blends. The cited pipe, its copy with a texture seam and the flat face cited below are separate inputs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only faces round a listed vertex are summed. An empty list resolves no pose. The generated cases "a vertex, an edge and the whole surface under linear blending add the same bits at the vertices that they share" and its dual-quaternion pair in [prepareSkinNormals.test.ts](../../src/internal/skinning/prepareSkinNormals.test.ts#L171) compare shorter lists with the whole one and detect a write at any other vertex.
- Shape construction: Two posed sums per point replace two shaded surfaces.
- Spatial queries: Faces are found once, through the corners of the mesh.
- Coupling: The displaced and the plain surface come from one palette and one pass over the vertices.
- Numerical decisions: [src/internal/skinning/prepareSkinNormals.test.ts#nothing is added where nothing is displaced](../../src/internal/skinning/prepareSkinNormals.test.ts#L194) detects an addition away from a displaced point. Its middle point allows 1e-12 for the rounding of a closed fan. [src/internal/skinning/prepareSkinNormals.test.ts#a mesh without indices reads consecutive vertices, and a flat face adds nothing](../../src/internal/skinning/prepareSkinNormals.test.ts#L265) covers faces without area. Under a nearly collapsed linear blend the way back to rest is damped, and the evaluator returns the greatest length by which a unit normal then stays short of its change. An addition that is cut to a stated greatest length counts the same way. [src/internal/skinning/restoreSkinOffset.test.ts#an offset of a stated greatest length comes as near as that length allows](../../src/internal/skinning/restoreSkinOffset.test.ts#L80) checks the cut. [prepareSkinSolver](../../src/internal/skin-keys/prepareSkinSolver.ts) and [dressModelSkins](../../src/internal/skin-keys/dressModelSkins.ts) hand the length on as `dulled` of `missed`. [src/internal/skinning/prepareSkinNormals.test.ts#a nearly collapsed blend tells how far a unit normal stays short, and nothing after it](../../src/internal/skinning/prepareSkinNormals.test.ts#L210) compares the returned length with a closed one. [src/internal/skin-keys/prepareSkinSolver.test.ts#a nearly collapsed blend tells how far a fold and a unit normal stay short, and an ordinary one tells nothing](../../src/internal/skin-keys/prepareSkinSolver.test.ts#L117) compares `dulled` with what the stored additions leave of the change of the drawn normals.
- Approximation: Normals are sums of face cross products, as the drawn mesh states them.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The evaluator holds the faces, the smooth groups and its sums, and clears the sums for each pose. The generated cases "a texture seam leaves no trace in a surface bent by linear blending" and its dual-quaternion pair in [prepareSkinNormals.test.ts](../../src/internal/skinning/prepareSkinNormals.test.ts#L136) compare a split surface with the whole one. [src/skinning/AutoMovieGeometrySkinning.test.ts#skin readers reuse topology and weights across pose edits and restored folds](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L96) returns to earlier poses and compares each answer with the first one of the same evaluator. The generated cases "a pose under linear blending adds the same after any other pose and other displacements" and its dual-quaternion pair in [prepareSkinNormals.test.ts](../../src/internal/skinning/prepareSkinNormals.test.ts#L243) compare four poses with fresh evaluators.

The posed places are written for every vertex of a face that is read, and both sums are cleared before they are added to. So nothing of an earlier pose reaches an answer. Changed points, indices, normals, weights or listed vertices need a new preparation, and changed targets need none. [prepareModelSkins](../../src/internal/skin-keys/prepareModelSkins.ts) hands in the smooth groups that it has resolved and keeps the evaluator over an edit that leaves all of its inputs.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.resolveSmoothVertices

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[resolveSmoothVertices](../../src/internal/skinning/resolveSmoothVertices.ts) maps each vertex to the first one with its point and its normal, so that a texture seam is shaded as one surface and a hard edge is not. [prepareModelSkins](../../src/internal/skin-keys/prepareModelSkins.ts), [prepareSkinNormals](../../src/internal/skinning/prepareSkinNormals.ts) and [prepareSkinSlopes](../../src/internal/skinning/prepareSkinSlopes.ts) use it. It reads points, normals and stated sources of any mesh.

[src/internal/skinning/resolveSmoothVertices.test.ts#copies of a point join where their normals agree](../../src/internal/skinning/resolveSmoothVertices.test.ts#L12) detects copies joined over an edge. [src/internal/skinning/resolveSmoothVertices.test.ts#a mesh without normals joins nothing](../../src/internal/skinning/resolveSmoothVertices.test.ts#L23) covers the identity.

The result is a grouping of the vertices of a mesh, a static reading of its shape, so it belongs to Geometry. Shading by it stays with the caller. Points join by the shared rule for physical points and normals by [weldDistance](../../src/internal/mesh-topology/weldDistance.ts), the relative precision of binary64 coordinates. Neither depends on a mesh, a part or a caller, and a skin is not needed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Without normals no point is resolved.
- Shape construction: None. The answer is one number for each vertex.
- Spatial queries: Copies of a point are found by [resolveSkinRepresentatives](../../src/internal/skinning/resolveSkinRepresentatives.ts). Those with other normals form a chain. A copy walks at most the different normals of its own point, so the work is bounded by the copies of each point times its different normals.
- Coupling: Points are joined first and their normals compared after that.
- Numerical decisions: Two unit normals agree where their squared distance is within the weld distance of one, 1e-12, so they part by at most 1e-6 radians. [src/internal/skinning/resolveSmoothVertices.test.ts#rounding does not part copies, and a slight edge does](../../src/internal/skinning/resolveSmoothVertices.test.ts#L17) checks turns of 1e-7 and 0.01 radians.
- Approximation: A copy is compared with the first of its group alone. The groups can depend on the vertex order where normals part by about 1e-6 radians. In every order two members of a group part by at most 2e-6 radians, far below the drawn tolerance of 0.5 degrees. [src/internal/skinning/resolveSmoothVertices.test.ts#a chain of slightly turned normals joins only what agrees with the first one of a group](../../src/internal/skinning/resolveSmoothVertices.test.ts#L39) checks such a chain in three orders.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The call keeps nothing and its caller owns the answer. The internal preparation of the normals accepts it from outside, so [prepareModelSkins](../../src/internal/skin-keys/prepareModelSkins.ts) resolves it once for the reach and the normals of a skin. It keeps the answer while positions, normals and stated sources are the same objects, which are all that the operation reads. A changed seam normal comes in a new array and is resolved again. The slope layout of a drawn skin is another request of Render and resolves its own. [src/internal/skin-keys/prepareModelSkins.test.ts#an edit draws as a fresh preparation, there and back, and keeps the parts that read nothing of it](../../src/internal/skin-keys/prepareModelSkins.test.ts#L146) changes the normals of a kept model and restores them. Its mesh has no texture seam. [src/internal/skinning/resolveSmoothVertices.test.ts#a normal that changes on one copy of a seam parts that point alone, and its return joins it again](../../src/internal/skinning/resolveSmoothVertices.test.ts#L27) changes the normals of a seam and restores them.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinJacobians

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareSkinJacobians](../../src/internal/skinning/prepareSkinJacobians.ts) gives the matrix that carries a rest displacement of a vertex to its posed displacement. [prepareHumanSkinTurnBack](../../../human/src/internal/skin-rig/prepareHumanSkinTurnBack.ts) and [prepareSkinHanging](../../src/internal/skinning/prepareSkinHanging.ts) use it.

The first turns displacements of a body back to rest, the second lays any mesh back to rest. The matrix follows from the stated rows and links alone.

[src/internal/skinning/prepareSkinJacobians.test.ts#refuses a mesh without a skin](../../src/internal/skinning/prepareSkinJacobians.test.ts#L169) covers the refusal. A short buffer is refused in [src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#verifies skin mesh, in-place skinning, Jacobians, offsets, normals, bone hold, heat weighting and contact across scales and methods](../../src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#L296).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only listed vertices are read. Translations are left out, because a displacement does not depend on them. An empty list resolves no pose.
- Shape construction: None.
- Spatial queries: None.
- Coupling: The matrix comes from the blend that also places the vertices.
- Numerical decisions: The generated cases "carries a rest displacement as linear skinning does" and its dual-quaternion pair in [prepareSkinJacobians.test.ts](../../src/internal/skinning/prepareSkinJacobians.test.ts#L144) compare a carried displacement with the difference of two placed surfaces within 1e-12. The two sides share one blend. [src/skinning/AutoMovieGeometrySkinning.test.ts#skin readers preserve all corner influences as attachment rows widen](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L24) compares that blend with a closed displacement for both methods. Cancelled dual quaternions give the rotation of the joint named under `prepareSkinMesh`.
- Approximation: None. For fixed weights the blend is affine in the rest point.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader holds the inverse rest frames and influence rows, and the caller holds the output. [src/skinning/AutoMovieGeometrySkinning.test.ts#skin readers reuse topology and weights across pose edits and restored folds](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L96) returns to earlier poses without a weight read. It compares each matrix with the first one of the same reader. The generated cases "a pose under linear blending adds the same after any other pose and other displacements" and its dual-quaternion pair in [prepareSkinNormals.test.ts](../../src/internal/skinning/prepareSkinNormals.test.ts#L243) also compare the matrices of four poses with fresh readers. Each call resolves its pose anew and writes all nine entries of every listed vertex, so no earlier pose remains in them. The matrices do not read the rest points, so moved points need no new reader. Changed weights or rest frames do.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareHanging

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareSkinHanging](../../src/internal/skinning/prepareSkinHanging.ts) gives a rigid mesh the weights of the skin beneath it, for a garment or for a solid on one anchor. A mesh that was laid on a posed skin is carried back to rest. [prepareDressingWearer](../../../human/src/internal/model/prepareDressingWearer.ts) uses it.

[src/internal/skinning/prepareSkinHanging.test.ts#a mesh with an anchor moves as one piece](../../src/internal/skinning/prepareSkinHanging.test.ts#L141) detects a stretched solid. [src/skinning/AutoMovieGeometrySkinning.test.ts#skin readers preserve all corner influences as attachment rows widen](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L24) detects a joint dropped from a row.

Cloth, solids and meshes laid on a pose take the same path. The nearest place decides alone, without a distance limit or a named part.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: An anchored mesh needs one nearest place for all its vertices. [src/skinning/AutoMovieGeometrySkinning.test.ts#skin readers index rotation misses once and bind one anchor per rigid attachment](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L56) counts one read of the anchor at two sizes.
- Shape construction: Positions, faces and normals of the mesh stay. Only a stance moves them back to rest. All vertices on an anchor share one matrix.
- Spatial queries: Every unanchored vertex asks one shared index for its nearest place on the skin.
- Coupling: Rows of the three corners are joined by joint. A row that outgrows the stride widens all rows of this mesh once. Two meshes hung on one skin can therefore differ in stride. [dressModelSkins](../../src/internal/skin-keys/dressModelSkins.ts) lays them to one stride when it joins them.
- Numerical decisions: [src/skinning/AutoMovieGeometrySkinning.test.ts#skin readers preserve all corner influences as attachment rows widen](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L24) follows three disjoint corners at the closed displacement `4x + 8y` for both methods. A stance is inverted by [restoreSkinOffset](../../src/internal/skinning/restoreSkinOffset.ts). The way back is exact up to rounding for a regular blend. For a linear one within half a degree of a half turn it stays continuous and within the limit derived under `prepareFoldOffsets`. The mesh then stands nearer to the skin than it lay, and `short` of the returned [IHungMesh](../../src/internal/skinning/IHungMesh.ts) states the greatest distance. A skin that blends by dual quaternions, as that of Human does, is never damped. [src/internal/skinning/prepareSkinHanging.test.ts#a mesh laid on a stance whose linear blend has nearly collapsed tells how far it stays short](../../src/internal/skinning/prepareSkinHanging.test.ts#L73) compares `short` with a closed distance and expects none under dual quaternions.
- Approximation: Weights are linear in the nearest face. Each corner of that face takes its own weights, so the carried place and the drawn face part by at most the farthest that a corner goes when it takes the weights of the place. The source derives this for both blends. What targets, correctives and contact add to the skin does not reach the hung mesh. The definition says so, and the gap to the drawn skin is off by at most the distance that these move the skin beneath. [src/internal/skinning/prepareSkinHanging.test.ts#a carried place parts from the drawn face by no more than a corner goes with the weights of the place](../../src/internal/skinning/prepareSkinHanging.test.ts#L89) compares the first distance with a closed one and with its bound for both blends. [src/internal/skinning/prepareSkinHanging.test.ts#a target of the skin does not reach what hangs on it, and changes the gap by no more than its own way](../../src/internal/skinning/prepareSkinHanging.test.ts#L113) checks the second one for a target. Correctives and contact have no such case.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One preparation holds the index of the skin for any number of meshes. [src/skinning/AutoMovieGeometrySkinning.test.ts#skin readers index rotation misses once and bind one anchor per rigid attachment](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L56) moves the anchor and back and compares each result with a fresh preparation. [src/internal/skinning/prepareSkinHanging.test.ts#a mesh that was laid on a bent skin goes back to rest with it, at the same distance](../../src/internal/skinning/prepareSkinHanging.test.ts#L53) checks a stance. The index is built in the preparation and never in a call, and each call writes arrays of its own. A changed skin or stance needs a new preparation.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinSlopes

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareSkinSlopes](../../src/internal/skinning/prepareSkinSlopes.ts) gives how each weight changes along the rest surface, which a shader needs for the normal of a blended surface. [buildModelTemplate](../../../render/src/internal/scene-assembly/buildModelTemplate.ts) draws with it, and [measureSkinSlopeBytes](../../src/internal/render-inventory/measureSkinSlopeBytes.ts) counts its storage. A skin whose weights do not change gets no layout. The shader itself stays in Render.

[src/internal/skinning/prepareSkinSlopes.test.ts#gives the slope of each weight along the surface, in 1/m](../../src/internal/skinning/prepareSkinSlopes.test.ts#L191) detects a wrong slope, unit or range. [src/internal/skinning/prepareSkinSlopes.test.ts#a skin of one set of weights has none](../../src/internal/skinning/prepareSkinSlopes.test.ts#L243) covers the absent layout.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A vertex whose faces lie in one set of weights gets no entry. Uniform weights end before the seam and face tables, but after the weights are copied and normalized. The separate `spread` query checks the face slopes against the rounded output. A normal write does none of that second pass.
- Shape construction: None. The layout refers to the vertices of the mesh.
- Spatial queries: Faces round a vertex are found once through the corners.
- Coupling: Copies on a texture seam read the faces of all of them. [src/internal/skinning/prepareSkinSlopes.test.ts#the copies of a texture seam read one slope](../../src/internal/skinning/prepareSkinSlopes.test.ts#L212) detects a seam.
- Numerical decisions: Sums run in binary64 and are stored in binary32. Rows are compared by the share of each joint after division by their sums. Shares count as equal within the rounding of that division, twice the number of influences times 2^-52, so equal rows of different scale cost no entries. [src/internal/skinning/prepareSkinSlopes.test.ts#equal shares at other scales, in another order and in split slots have none](../../src/internal/skinning/prepareSkinSlopes.test.ts#L250) checks such rows, and that a share that differs by 1e-12 still counts.
- Approximation: [The layout](../../src/internal/skinning/ISkinSlopeLayout.ts) exposes the largest sum of differences between face slopes and the rounded slopes at a corner. For a linear blend, let r bound the joint images relative to the blend reference and s be the least stretch of the written tangent map. The tangent error on a unit vector is at most r times this spread. When that product is less than s, its ratio to s bounds the sine of the normal turn. Otherwise the orientation is unresolved. [The strip and tube control](../../src/internal/skinning/prepareSkinSlopes.test.ts#L128) compares the actual turns at four bends with this bound and checks the closed secant jumps at three densities and twice the size. A sharp change of slope keeps its jump under subdivision. The estimate covers the choice of slopes, without a guarantee for arbitrary curvature or a nonlinear blend.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The layout depends on weights, faces and smooth groups. Moved points are written again through the same layout. [src/skinning/AutoMovieGeometrySkinning.test.ts#skin readers reuse topology and weights across pose edits and restored folds](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L96) edits the extent and back and compares with a separate layout. Every sum is cleared before a vertex is added up, and every entry is written, so a second write leaves nothing of the first. In Render, [buildModelTemplate](../../../render/src/internal/scene-assembly/buildModelTemplate.ts) prepares one layout for a skinned part and its pieces, and [writeShapeSlopes](../../../render/src/internal/scene-assembly/writeShapeSlopes.ts) writes an edited shape through it. The byte count of the inventory is a request of its own that draws nothing, and it prepares a layout for its answer. Points that move so that groups change need a new preparation.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinHold

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareSkinHold](../../src/internal/skinning/prepareSkinHold.ts) draws a blended point back towards its bones by how much farther from them it lies than at rest. The bones are supplied, so no body part is named. [prepareSwingTargets](../../../human/src/internal/body-correctives/prepareSwingTargets.ts) uses it.

[src/internal/skinning/prepareSkinHold.test.ts#a pose at rest moves nothing](../../src/internal/skinning/prepareSkinHold.test.ts#L61) and [src/internal/skinning/prepareSkinHold.test.ts#a point no farther from its bones than at rest stays, and so does one of a single bone](../../src/internal/skinning/prepareSkinHold.test.ts#L75) detect a displacement that was not asked for.

The caller states the exponent of the mean and the two shares between which the way back sets in, by [ISkinHoldRule](../../src/internal/skinning/ISkinHoldRule.ts). Without a rule every point that several bones move takes the plain mean, so no chosen value is left in the hold itself. Human states an exponent of 1/2 and the shares 0.01 and 0.05 as its own values.

The way back is turned into the rest frame by [restoreSkinOffset](../../src/internal/skinning/restoreSkinOffset.ts), whose limit is derived under `prepareFoldOffsets`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [listHeldVertices](../../src/internal/skinning/listHeldVertices.ts) selects the points that several bones move. Only these are blended and measured. Without one, the evaluator does nothing.
- Shape construction: The answer is a rest displacement. No surface is built.
- Spatial queries: Each point is measured to the pieces of its own bones, a few for each. No index is needed.
- Coupling: The way back is the power mean of the excess over the bones. With an exponent below 1, a bone that the point has not left keeps it small. [src/internal/skinning/prepareSkinHold.test.ts#a joint without a bone asks for nothing and holds the way back small](../../src/internal/skinning/prepareSkinHold.test.ts#L82) compares the plain mean and two halvings of the exponent with closed distances. [src/internal/skinning/listHeldVertices.test.ts#the way back sets in between the two stated shares of a second bone, and at once without them](../../src/internal/skinning/listHeldVertices.test.ts#L32) checks the stated shares.
- Numerical decisions: The nearest point on a piece is found after division by its largest side, so its square does not overflow. [src/internal/skinning/prepareSkinHold.test.ts#a piece whose squared length overflows or underflows holds a point as its ends say](../../src/internal/skinning/prepareSkinHold.test.ts#L100) compares pieces of 1e200 m and 1e-200 m with closed distances. The power is taken by square roots and undone by as many squarings, so its rounding doubles with each halving of the exponent, as [ISkinHoldRule](../../src/internal/skinning/ISkinHoldRule.ts) states. Human halves it once. Under a nearly collapsed linear blend the way back is damped, and the evaluator returns the greatest distance that is not reached. [src/internal/skinning/prepareSkinHold.test.ts#a linear blend that a half turn collapses tells how far the way back stays short](../../src/internal/skinning/prepareSkinHold.test.ts#L115) compares it with a closed distance and expects zero under dual quaternions.
- Approximation: The mean is the declared law for the bulge of a blend. It is not fitted to another one, so it has no fitting error. [src/internal/skinning/prepareSkinHold.test.ts#a bend pulls points back towards the bones they leave](../../src/internal/skinning/prepareSkinHold.test.ts#L65) checks the direction and a range.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The evaluator holds the selected points, their shares and rest distances. [src/skinning/AutoMovieGeometrySkinning.test.ts#skin readers reuse topology and weights across pose edits and restored folds](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L96) returns to earlier poses without a weight read. It compares each answer with the first one of the same evaluator. [src/internal/skinning/prepareSkinHold.test.ts#a pose takes the same way back after any other pose](../../src/internal/skinning/prepareSkinHold.test.ts#L131) compares five poses with fresh evaluators. The posed places and matrices are written for every selected point before they are read, so no earlier pose remains in them. The evaluator adds to the supplied displacements, which the definition asks to be zero, so the caller clears them. Changed bones, weights, rest points or rule need a new preparation.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareRestSphere

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareRestSphere](../../src/internal/skinning/prepareRestSphere.ts) gives a sphere round packed rest points for the pose envelope. [computeSkinPoseEnvelope](../../../render/src/internal/skeletal-pose/computeSkinPoseEnvelope.ts) keeps it with the version of the position buffer.

[src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#computes rest sphere and pose envelope for dual-quaternion and linear palettes](../../src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#L38) checks a centre and a radius. [src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#handles empty inputs and resolves smooth vertices and skin weight slopes across scales](../../src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#L208) covers no points. Any packed points are accepted, and nothing about a skin is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Two passes over the points give the centre and the radius, and one square root serves all of them. [src/skinning/AutoMovieGeometrySkinning.test.ts#skin envelopes read each rest point twice and retain their workspace across palette edits](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L172) counts six reads for each of 8 and 16 points.
- Shape construction: Not applicable. No shape is built.
- Spatial queries: Reviewed, nothing to prune. The farthest point can be any of them, so each is read once per pass.
- Coupling: Reviewed and applied. The radius is taken from the centre of the bounds. The least sphere would need a solve over the points and only make the envelope smaller.
- Numerical decisions: The centre is a midpoint that does not overflow. Squares outside the normal range are replaced by a scaled length. [src/skinning/AutoMovieGeometrySkinning.test.ts#skin envelopes preserve finite radii and centres outside the squared range](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L208) compares three such scales with closed values.
- Approximation: The radius is rounded to nearest, so a farthest point can lie outside it by a few roundings of 2^-53 of the radius. The consumer [computePoseEnvelope](../../src/internal/skinning/computePoseEnvelope.ts) grows the radius by its `relativeError`. Its default is at least 64 roundings of 2^-53. Render takes that default and pads the sphere by the rounding of its own blend in binary32. A caller that states zero accepts the rounding, as the definition says.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The call keeps nothing. Its answer serves all poses until a rest point changes. [src/skinning/AutoMovieGeometrySkinning.test.ts#skin envelopes read each rest point twice and retain their workspace across palette edits](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L172) edits the radius and back. [packages/render/src/internal/skeletal-pose/computeSkinPoseEnvelope.test.ts#centres the sphere on the anchor image and grows the rest radius by the spread, then pads it](../../../render/src/internal/skeletal-pose/computeSkinPoseEnvelope.test.ts#L93) checks the kept version. Its result on this source is outstanding. [computeSkinPoseEnvelope](../../../render/src/internal/skeletal-pose/computeSkinPoseEnvelope.ts) calls it again only for another position buffer or another version of it.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.createSkinEnvelopeWorkspace

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[createSkinEnvelopeWorkspace](../../src/internal/skinning/createSkinEnvelopeWorkspace.ts) gives the caller the scratch arrays of the pose envelope, so that no module keeps them. [createSkinPose](../../../render/src/internal/skeletal-pose/createSkinPose.ts) owns one for each posed skin.

[src/skinning/AutoMovieGeometrySkinning.test.ts#skin envelopes read each rest point twice and retain their workspace across palette edits](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L172) detects an array replaced between poses. The workspace knows a number of joints and nothing of the skin.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Four arrays hold one number for each joint of the first size. [computePoseEnvelope](../../src/internal/skinning/computePoseEnvelope.ts) replaces them only for more joints. Without a size they are empty and cost nothing until the first envelope.
- Shape construction: Not applicable. The operation allocates and builds no shape.
- Spatial queries: Not applicable. No place is asked for.
- Coupling: Reviewed, nothing to separate. `computePoseEnvelope` writes the three images and the reach of every joint in use before it reads them, so no value passes from one pose to the next.
- Numerical decisions: Not applicable. The arrays start at zero and hold binary64 numbers. No sign or limit is decided here.
- Approximation: Not applicable. No number is rounded or fitted.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The cited case grows a workspace from one joint to 8 and 16, edits the radius and restores it, and compares each envelope with that of a fresh workspace. The arrays stay the same objects while the number of joints does. For fewer joints the longer arrays stay too. [computePoseEnvelope](../../src/internal/skinning/computePoseEnvelope.ts) reads no place beyond the joints in use and writes each of those first, so an earlier skin cannot reach the answer. No module keeps a workspace.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.computePoseEnvelope

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[computePoseEnvelope](../../src/internal/skinning/computePoseEnvelope.ts) gives a sphere that holds a posed skin, from the joints and the rest sphere alone. Without joints it answers `null`. Where blended rotations can cancel it answers an infinite radius, so a culling reader keeps the skin. [computeSkinPoseEnvelope](../../../render/src/internal/skeletal-pose/computeSkinPoseEnvelope.ts) uses it.

[src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#encloses the skin of two joints in a thousand poses, blended by matrices and by dual quaternions](../../src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#L79) detects a posed point outside the sphere with its own blend. The palette and the pair table come from the caller, and whether a skin is drawn stays with Render. A reader that blends in another precision states its rounding as `relativeError`, or pads the sphere by itself, as Render does for its shader in binary32. A caller that states none gets the rounding of a blend in binary64, which is that of this package. It counts 64 roundings for up to eight blended joints and two more for each further one, as the source derives.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: No vertex is skinned. A supplied pair table limits the rotation products to joints that one vertex blends. Without it every pair of joints is multiplied.
- Shape construction: None.
- Spatial queries: The anchor is the joint image with the least distance to its farthest one. Images on a line along an axis need their two ends. Other images measure one anchor after another and end each as soon as its reach meets the best whole one. The first anchor of equal reach stays. A joint that ends early already reaches as far as an earlier one, so it can never be the first with the least reach. The anchor is therefore the one of a full search. The worst case remains every ordered pair.
- Coupling: The spread is divided by the least length of a blended rotation, which follows from the least product and the most joints of a vertex. A vertex whose rotations cancel follows one joint alone. It then stays within the undivided spread, so the sphere holds it too. [src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#grows the spread by the least length of a blended rotation, without a bound where two can cancel](../../src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#L148) compares it with closed radii.
- Numerical decisions: `relativeError` covers the rounding of images, products and the reader's blend. The blend divides by the length of a sum, so its rounding grows as that length falls. The radius grows by the same factor, and it also counts the distance of the rest centre from the origin, as the source derives. Where the least length is at most four times the stated error, the direction of the sum fades and the radius is infinite. With a stated error of zero the sphere holds only up to rounding. [src/internal/skinning/computePoseEnvelope.test.ts#a reader that states no error has 64 roundings of binary64 up to eight joints, and two more for each further one](../../src/internal/skinning/computePoseEnvelope.test.ts#L54) checks the default at 1, 8, 9 and 24 joints. [src/internal/skinning/computePoseEnvelope.test.ts#a stated error grows with the division through a short blend, and with the distance of the rest centre](../../src/internal/skinning/computePoseEnvelope.test.ts#L63) compares a closed radius and both sides of the infinite one. [src/internal/skinning/computePoseEnvelope.test.ts#the sphere holds what a reader in binary32 draws of a skin far from its origin through short blends](../../src/internal/skinning/computePoseEnvelope.test.ts#L81) detects a point outside the sphere with a blend of its own in binary32.
- Approximation: The sphere is an upper bound and may be larger than needed. [src/internal/skinning/computePoseEnvelope.test.ts#the anchor of joint images spread in space is the one of a full search, and each joint alone stays in its sphere](../../src/internal/skinning/computePoseEnvelope.test.ts#L141) compares the anchor of 3, 7 and 40 joints with a full search. It also checks where each joint alone places a point of the skin, which is where a vertex goes whose rotations cancel. In Render, [packages/render/src/internal/skeletal-pose/computeSkinPoseEnvelope.test.ts#divides the spread by the least length of a blended rotation, which is zero a whole turn apart](../../../render/src/internal/skeletal-pose/computeSkinPoseEnvelope.test.ts#L112) compares the growth with closed radii.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The rest sphere and the workspace come from the caller and nothing else is kept. [src/skinning/AutoMovieGeometrySkinning.test.ts#skin envelopes read each rest point twice and retain their workspace across palette edits](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L172) limits the palette reads and compares with a fresh workspace after an edit and its undo. [packages/render/src/internal/skeletal-pose/computeSkinPoseEnvelope.test.ts#anchors on the image in the middle of a row of joints](../../../render/src/internal/skeletal-pose/computeSkinPoseEnvelope.test.ts#L57) checks the anchor on a line. Its result on this source is outstanding. Every palette is new, so no index over the joints would serve a second pose.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.weighBones

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[meshBoneHeat](../../src/internal/model-skin/meshBoneHeat.ts) weighs each vertex of an outward surface by the heat of the bones that it sees inside the body, after Baran and Popović. Bones, held weights and joint widths are supplied, so no body part is named. [weighSkinRows](../../../human/src/internal/skin-weights/weighSkinRows.ts) uses it for a whole body with joints, and [stateHumanSkinChains](../../../human/src/internal/skin-rig/stateHumanSkinChains.ts) for chains without them. The solver [boneHeat](../../src/internal/model-skin/boneHeat.ts) also serves cover weights.

[src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#verifies skin mesh, in-place skinning, Jacobians, offsets, normals, bone hold, heat weighting and contact across scales and methods](../../src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#L296) checks symmetric weights, their sum and the refusal without bones.

Each joint states its thickness and how much wider the blend may get for each metre from it. Without a growth the joint limits the blend to its thickness everywhere. Human states a quarter in [skinJointThickness](../../../human/src/internal/skin-weights/skinJointThickness.ts) as its own value. The one length that the operation sets itself is the weld distance of the mesh, which follows from the rounding of its coordinates. [src/internal/model-skin/boneHeat.test.ts#each joint limits the heat by its own growth, and one without a growth limits the whole surface](../../src/internal/model-skin/boneHeat.test.ts#L537) compares both kinds of joint with closed weights. [src/internal/model-skin/boneHeat.test.ts#a search among many joints of different growths finds the narrowest one of each point](../../src/internal/model-skin/boneHeat.test.ts#L564) detects a joint that the search by groups skips wrongly.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A bone gets a column only where it gives heat. Held vertices leave the system.
- Shape construction: Areas and cotangents are read from the faces once. A face without area carries no heat.
- Spatial queries: Visibility asks the supplied caster or builds one. A ray that repeats the one before is cast once. The last blocking face is tried before the tree. Bounds skip far bones where a surface has enough of them. A group of joints is skipped by its least thickness and its least growth, so no joint in it could answer less. [src/skinning/AutoMovieGeometrySkinning.test.ts#skin heat shares coincident bone rays and agrees with an independent mesh query](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L230) counts three casts for 8 and 16 equal bones.
- Coupling: All bones are solved over one system of heats and edges. Where it falls into pieces that pass no heat to each other, [splitSparseLdl](../../src/internal/sparse-linear-algebra/splitSparseLdl.ts) separates their factors and [solveSparseLdlParts](../../src/internal/sparse-linear-algebra/solveSparseLdlParts.ts) sweeps each piece only for the bones that load it.
- Numerical decisions: A bone within twice the weld distance of a vertex counts as seen. Shares below zero are cut and the rest is divided by its sum. The cited cases reach a sum of one to five digits.
- Approximation: The weights are defined as the equilibrium of the discrete heat on the given triangles, as in the cited method. They stand for no finer surface, so another mesh of the same shape can have other weights. [solveCoverHeat](../../src/internal/model-skin/solveCoverHeat.ts) solves that equilibrium directly and refines it until the last correction is at most 1e-12 of the greatest share. It throws where the corrections do not settle.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The call keeps nothing, so an edit and its undo give what fresh calls give. A supplied caster saves the tree, and it must belong to the same mesh. [weighSkinRows](../../../human/src/internal/skin-weights/weighSkinRows.ts) hands in the caster with which it measured the joints. With `holdMore` the second solve keeps the heats and edges of the first and casts no ray again. The ray case compares a supplied caster that blocks nothing with the built one. The generated cases "a new hold warms a blind piece without another search, with an earlier hold false" and its pair with an earlier hold in [boneHeat.test.ts](../../src/internal/model-skin/boneHeat.test.ts#L56) compare a second solve with a fresh one over the same held vertices and count the rays. [src/internal/model-skin/boneHeat.test.ts#a face moved out of the way and back gives the point behind it to the near bone and to the far one again](../../src/internal/model-skin/boneHeat.test.ts#L641) moves an obstacle and restores it.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinContact

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareSkinContact](../../src/internal/skinning/prepareSkinContact.ts) writes the rest surface with what correctives, strain and contact add at one pose. It names no renderer.

The input is a mesh with what it declares, its links at rest and one resolved pose. The result is a whole rest surface for a reader that blends the joints itself. It is a shape at one pose without contact forces, so it belongs to Geometry. It shares the work of [prepareMeshContact](../../src/internal/implicit-surface/prepareMeshContact.ts), whose answers are sparse displacements or posed places. No part is named.

For contact the prepared mesh uses the shared [area test](../../src/internal/implicit-surface/holdImplicitOrientation.ts) described under `prepareContact`. Its limit follows from the first zero of projected area. A connected patch can therefore leave some penetration, reported through `missed`. [The push and release case](../../src/internal/skinning/prepareSkinContact.test.ts#L177) checks that the next free pose retains no such shift.

[src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#prepares pure-geometry skin contact binding for a mesh on one link](../../src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts#L179) covers a mesh without either. [src/internal/skinning/prepareSkinContact.test.ts#moves each vertex by its own displacement, also where the first ones stay](../../src/internal/skinning/prepareSkinContact.test.ts#L30) detects a displacement written at a wrong vertex.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The fold evaluator and the contact are prepared at the first evaluation that needs them. Normals are written only into a supplied buffer.
- Shape construction: The answer is a rest shape in the vertex order of the mesh.
- Spatial queries: [prepareMeshContact](../../src/internal/implicit-surface/prepareMeshContact.ts) finds the regions that overlap in the pose.
- Coupling: The fold offsets are solved once and handed to strain and contact, which work on the moved surface.
- Numerical decisions: Sums are stored in binary32. `displacedCount` counts the displaced vertices of a contact or strain. A skin with correctives alone answers the size of its moved list in every pose, as [ISkinContactBinding](../../src/internal/skinning/ISkinContactBinding.ts) states.
- Approximation: The bounds of the sampled fields and of the strain solve apply here as in `prepareMeshContact`. What the strain, the contact and the correctives do not meet is reported in `missed`, that of the correctives also for a skin without contact. The fields come with the mesh. How near a fitted one lies to its skin is answered under `fitRegion`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The binding holds both evaluators and writes every output number again in each call. [src/skinning/AutoMovieGeometrySkinning.test.ts#skin readers reuse topology and weights across pose edits and restored folds](../../src/skinning/AutoMovieGeometrySkinning.test.ts#L96) alternates poses without a weight read. The positions start from the rest shape and the normals from zero in every call, and only the vertices that the present pose reports are added. A pose without contact therefore keeps nothing of one with it. A changed mesh or rest needs a new binding. [src/internal/skinning/prepareSkinContact.test.ts#leaves nothing of a corrected pose in a free one that follows it](../../src/internal/skinning/prepareSkinContact.test.ts#L159) follows a pose that the strain corrects with a free one and returns to it, with normals, and compares each with a fresh binding. [src/internal/skinning/prepareSkinContact.test.ts#leaves nothing of a push between two regions in a free pose that follows it](../../src/internal/skinning/prepareSkinContact.test.ts#L177) does the same with two tubes that press each other.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinFoldTopology

[Public definition](../../src/skinning/AutoMovieGeometrySkinning.ts). Current production changes await independent review, Geometry CI and the affected consumer suites.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareSkinFoldTopology](../../src/internal/skinning/prepareSkinFoldTopology.ts) prepares seam groups and ordered welded neighbours for one rest mesh or patch. [prepareFoldOffsets](../../src/internal/skinning/prepareFoldOffsets.ts) and [prepareSkinFolds](../../src/internal/skinning/prepareSkinFolds.ts) accept this topology. [prepareSwingTargets](../../../human/src/internal/body-correctives/prepareSwingTargets.ts) prepares one for the skin of a body at the first ball with folds. It cuts the patch of each ball out of the graph for both widths of its folds, and hands the graph to `prepareFoldOffsets` where a ball needs the offsets of the drawn skin.

[src/internal/skinning/prepareSkinOffsets.test.ts#separate folds follow their own triangles on indexed and expanded skins](../../src/internal/skinning/prepareSkinOffsets.test.ts#L498) passes the topology of another seam table and detects a result taken from it. The graph reads points, faces and stated sources alone. It holds no threshold of its own and names no fold and no body part. In Human, the generated cases "the swing graph matches an isolated fold patch with both copies moving false" and its pair with `true` in [prepareSwingTargets.test.ts](../../../human/src/internal/body-correctives/prepareSwingTargets.test.ts#L285) compare the patch that Human cuts out with a graph built for the patch alone. Their results on this source are outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Group members and neighbours are built once, on explicit request. A preparation without a topology builds none before a fold works.
- Shape construction: Not applicable. The faces stay, and the graph refers to the vertices of the mesh.
- Spatial queries: Reviewed and applied. [resolveFoldGroups](../../src/internal/skinning/resolveFoldGroups.ts) joins the copies of a point, by stated sources where the mesh has them. Two passes over the corners from [skinFoldIndices](../../src/internal/skinning/skinFoldIndices.ts) then count and fill the neighbours, so the work follows the number of corners.
- Coupling: Ordinary and wider folds use one graph and keep their own vertices and pose buffers. The case cited under reuse counts no index read for the second and third use.
- Numerical decisions: Groups and offsets are whole numbers. [prepareSkinFolds](../../src/internal/skinning/prepareSkinFolds.ts) finds the same neighbours by a separate walk over the corners when it gets no graph. The case cited under reuse compares both, bit by bit, on a surface whose centre has a seam copy.
- Approximation: Not applicable. No number is fitted, and the seam rule is that of the mesh.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The caller holds the graph for immutable rest arrays. A replaced index array drops it. Replaced positions or stated sources resolve the groups again, and the graph serves only if they are equal. [src/internal/skinning/prepareSkinOffsets.test.ts#reuses precomputed fold topology across ordinary and wider folds without rescanning indices, skips sweeps on inactive poses, and matches under shuffled bones](../../src/internal/skinning/prepareSkinOffsets.test.ts#L414) compares two fold widths with separate preparations and counts the index reads. The definition asks for an immutable rest surface, so an index array edited in place needs a new graph. [prepareSwingTargets](../../../human/src/internal/body-correctives/prepareSwingTargets.ts) prepares one for a call, uses it for every ball and drops it with the call.

- satisfied: true
