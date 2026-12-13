# src/skinning/AutoMovieEngineImplicitSkinning.ts#AutoMovieEngineImplicitSkinning.fitRegion

## @evidence contracts/development/common.md#meaningful-documentation

The fitter reads rest positions in metres, unit normals in the same frame and the vertices assigned to one carrier. A segment identifies its axis and joined endpoints. A closed part can omit it. A degenerate fit yields null.

## @evidence contracts/development/implementation.md#principled-implementation

Vaillant et al. (2013), section 4.1, supplies the joined-end removal distance and outward closures. Deterministic farthest-point samples spread the remaining centres. The Hermite fit uses the cubic radial basis and the samples’ value and gradient constraints.

## @evidence contracts/development/implementation.md#efficient-algorithms

Farthest-point sampling updates one nearest distance per retained vertex and centre. The dense solve grows cubically with centre count. The field keeps the coefficients, support radius and rest bounds for reuse.

# src/skinning/AutoMovieEngineImplicitSkinning.ts#AutoMovieEngineImplicitSkinning.prepareContact

## @evidence contracts/development/common.md#meaningful-documentation

This reader accepts bones in rest order and positions already skinned in their frame. It returns posed shifts in metres indexed by original vertex. Invalid pairs or negative clearance fail during preparation.

## @evidence contracts/development/implementation.md#principled-implementation

The paired fields move with their carriers. Newton steps reduce the difference between the largest invading field and the vertex’s own field. The rest excess prevents motion solely from fitted overlap at rest. The clearance separates the two sampled surfaces around the crease.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation computes membership and rest excess once. Each participating field and its gradient are sampled on a 32 × 32 × 32 grid (Vaillant et al. 2013, section 6). All instances read the same trilinear samples in carrier coordinates, with zero value and gradient outside the support box. The reader owns its transforms, boxes and gradients. Each pose tests the boxes and visits vertices of overlapping pairs. Field evaluation runs inside the partner bounds and stops on convergence or the iteration limit.

# src/skinning/AutoMovieEngineImplicitSkinning.ts#AutoMovieEngineImplicitSkinning.prepareMeshContact

## @evidence contracts/development/common.md#meaningful-documentation

The mesh needs a skin and either a strain policy or contact fields whose carriers exist in the rest list. The result creates independent workspaces for sparse corrections or complete positions. Both use posed bones in rest order and the current helper articulation. Strain uses driven weights. Final positions, contact and normal reconstruction also include resolved expressions.

## @evidence contracts/development/implementation.md#principled-implementation

For fixed weights and rotations the vertex transform has the form Ax + b. Strain fits the driven surface to the local matrices A and limits principal stretch. Adding a rest expression d after this solve adds A d in posed space. Project contact on that complete surface. A draw requesting a rest correction for a posed shift c needs a solution of A u = c. A singular transform has no unique inverse and the sparse reader throws. The complete reader can still write the forward positions.

## @evidence contracts/development/implementation.md#efficient-algorithms

The model shares field membership, rest excess and the sparse cotangent operator. On first use the sparse contact-only reader partitions all deltas by region and skips disjoint boxes at sampling. The complete reader evaluates every point once and scatters the matrices that feed the strain solve. A fitting caller requesting all derivatives gets the dense matrix output and the strain solver reads its subset from that output. Workspace storage grows linearly in corners, vertices and target entries. Each instance owns its buffers for the lifetime of its reader.

# src/skinning/AutoMovieEngineImplicitSkinning.ts#AutoMovieEngineImplicitSkinning.bakeInBetweens

## @evidence contracts/development/common.md#meaningful-documentation

The caller supplies an increasing angle interval, displacement sampler, tolerance in metres and sample budget. The returned sparse samples include the endpoints in angle order.

## @evidence contracts/development/implementation.md#principled-implementation

Each interval compares its piecewise linear prediction with direct samples at one quarter, one half and three quarters. A missing entry contributes zero displacement. The budget bounds subdivision, so it can terminate before the measured tolerance is met.

## @evidence contracts/development/implementation.md#efficient-algorithms

Breadth-first subdivision passes each quarter sample to its child interval as the new midpoint. Only pending intervals and retained samples keep the bounded set of sparse displacements.

# src/skinning/AutoMovieEngineImplicitSkinning.ts#AutoMovieEngineImplicitSkinning.IContactInput

## @evidence contracts/development/common.md#meaningful-documentation

Fields and carrier indices share region order. Positions are flat metre triples in the rest frame. Membership uses the original vertex order and minus one for an excluded point.

## @evidence contracts/development/design.md#principled-representation

The model builder supplies parallel arrays for the fitted fields. Projection rejects a negative clearance, a self pair and a region outside the field list.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Mesh preparation resolves carrier names once. The lower-level reader accepts indices directly so a caller that already skins the surface can use the same field equations.

# src/skinning/AutoMovieEngineImplicitSkinning.ts#AutoMovieEngineImplicitSkinning.IProjectContact

## @evidence contracts/development/common.md#meaningful-documentation

A projection reads a complete pose in rest order and the posed positions belonging to that surface.

## @evidence contracts/development/design.md#principled-representation

Its closure carries and bounds the fields before querying positions. Both arguments describe one pose, eliminating dependence on prior sample order.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The reader of an already posed surface needs only the current bones and positions. The closure keeps the rest data and all field arithmetic private.

# src/skinning/AutoMovieEngineImplicitSkinning.ts#AutoMovieEngineImplicitSkinning.IProjection

## @evidence contracts/development/common.md#meaningful-documentation

Each increasing vertex index corresponds to a posed displacement triple in metres.

## @evidence contracts/development/design.md#principled-representation

The projector gathers each invaded vertex once, sorts by original mesh index and reorders the three components together. Empty arrays express an untouched surface.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The sparse lists allow the caller to add only the moved entries. The mesh reader also uses the same order when requesting Jacobians.

# src/skinning/AutoMovieEngineImplicitSkinning.ts#AutoMovieEngineImplicitSkinning.IMeshContact

## @evidence contracts/development/common.md#meaningful-documentation

Each pose instance binds either a sparse correction reader or a complete position reader. Both use the prepared clinical axes unless their caller supplies instance axes.

## @evidence contracts/development/design.md#principled-representation

Each factory binds the same rest bones, field membership and strain topology to one mutable workspace. Both compute positions and derivatives from the same weighted affine map for the requested pose.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Render requests sparse rest offsets for vertex shaders and supplies the instance’s axes. Human uses the prepared axes and reads full CPU positions. Preparing a contact bake also needs the sparse offsets to author rest morphs.

# src/skinning/AutoMovieEngineImplicitSkinning.ts#AutoMovieEngineImplicitSkinning.IMeshPlacement

## @evidence contracts/development/common.md#meaningful-documentation

Both methods overwrite one XYZ triple per original vertex in skeleton world space, in metres. Bones follow rest order. Weights follow source target order. The projected path accepts separate driven and full weights, with the latter defaulting to the former. Its optional derivative output holds nine row-major entries per vertex. A wrong buffer length raises a range error.

## @evidence contracts/development/design.md#principled-representation

The raw reader places the weighted rest surface. The projected reader reconstructs the driven positions, adds the remaining expression displacement through the skinning map and then resolves contact. Its derivative describes skinning at fixed weights, excluding the subsequent constraints. Each pose supplies the inputs required for that sample. The caller owns the output buffers.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Human reads the projected body or an articulated mouth part. Consonant fitting samples a raw jaw-carried tongue and the projected tongue with helpers active. It uses the derivative of the latter’s skinning map to fit a rest-space target. Both reads reuse the same binding. Ordinary position queries need no dense matrix output or inverse.

# src/skinning/AutoMovieEngineImplicitSkinning.ts#AutoMovieEngineImplicitSkinning.IProjectMeshContact

## @evidence contracts/development/common.md#meaningful-documentation

The reader consumes posed bones, optional driven weights in target order and optional helper poses. Its output uses the source mesh’s vertex numbers. For a strain mesh with authored normals, Render supplies a source-sized buffer. Only triples at the normal indices are valid. These include fixed corners of changed faces, which are absent from the displacement list. Their normals include every incident triangle on both sides of the boundary. The engine accumulates oriented incident areas on the reconstructed surface, then undoes the shader’s direction transform and subtracts the resolved normal deltas. Position-only readers skip this work.

## @evidence contracts/development/design.md#principled-representation

Contact alone restricts all targets to the same members as the skin positions and preserves their source slots. With strain, the reader adds the resolved minus driven displacement after reconstruction. It requests full weights from the callback only for active contact or corrected normals. Without the callback the driven weights describe the complete pose.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The renderer applies the rest offsets before drawing relative morphs. Human’s bake stores those same offsets as sampled targets. The optional normal output belongs to Render, and the sparse result identifies the valid entries.

# src/skinning/AutoMovieEngineImplicitSkinning.ts#AutoMovieEngineImplicitSkinning.IDisplacement

## @evidence contracts/development/common.md#meaningful-documentation

The result pairs each moved vertex with two metre triples. When a renderer requests normals, `normalVertices` lists the source indices whose normals changed. Its fixed neighbours do not enter the displacement count. Positions are offsets in the rest frame and shifts are offsets in the posed frame. Regions counts the participating regions.

## @evidence contracts/development/design.md#principled-representation

Solving a Jacobian per moved vertex preserves the shared vertex ordering. Empty shifts can mean disjoint boxes or an overlapping pair requiring no correction. The region count separates those outcomes.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The two representations let the CPU and vertex shader reach the same location without skinning the full surface twice. Capture uses the count to identify active frames.
