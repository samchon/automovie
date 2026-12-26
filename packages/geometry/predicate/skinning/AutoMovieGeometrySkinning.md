# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.computePoseEnvelope

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`computePoseEnvelope`, `hypotBinary64` and its bit-exact `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `computePoseEnvelope` (src/skinning/AutoMovieGeometrySkinning.ts:206) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`computePoseEnvelope`, `hypotBinary64`) was read in full. Method: joint-image culling sphere anchored at the minimum-reach joint image, expanded by the Frobenius operator norm bound `sqrt(1 + ||G - I||_F)` for linear blend skinning or the dual-quaternion divisor lower bound `1 / sqrt(m + (1 - m) / n)` (`computePoseEnvelope.ts`, citing Kavan et al., *Geometric Skinning with Approximate Dual Quaternion Blending*, ACM TOG 27(4), 2008). Numerals `24` (`DEFAULT_JOINT_STRIDE`: 16-float 4x4 matrix + 8-float dual quaternion), `1 / 262144` (`2^-18` GPU float32 relative safety margin), `4`, `7`, `11`, `12`, `14`, `15`, `16` are column-major 4x4 + quaternion offsets. No-value/unbounded cases: empty `usedJoints` returns `null`, cancelling dual-quaternion rotations (`square <= 0`) yield `radius: Infinity`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts, 'encloses the skin of two joints in a thousand poses, blended by matrices and by dual quaternions', 'grows the spread by the least length of a blended rotation, without a bound where two can cancel', and 'handles empty inputs and resolves smooth vertices and skin weight slopes across scales', call `computePoseEnvelope` through the public namespace across 1,000 random 3D poses, cancelling rotations (`Infinity`), and empty `usedJoints` (`null`).

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.createSkinEnvelopeWorkspace

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`createSkinEnvelopeWorkspace`, `createSkinEnvelopeWorkspace`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `createSkinEnvelopeWorkspace` (src/skinning/AutoMovieGeometrySkinning.ts:195) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`createSkinEnvelopeWorkspace`, `createSkinEnvelopeWorkspace`) was read in full. Method: allocation, or a sphere at the centre of the axis-aligned box of the positions; no positions give radius 0. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts, 'encloses the skin of two joints in a thousand poses, blended by matrices and by dual quaternions' and 'handles empty inputs and resolves smooth vertices and skin weight slopes across scales', call `createSkinEnvelopeWorkspace` through the public namespace and reuse it across 1,000 poses and empty joint sets.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareRestSphere

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareRestSphere`, `prepareRestSphere`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepareRestSphere` (src/skinning/AutoMovieGeometrySkinning.ts:187) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareRestSphere`, `prepareRestSphere`) was read in full. Method: allocation, or a sphere at the centre of the axis-aligned box of the positions; no positions give radius 0. Its numerals above 3 are those of that definition: `0.5` (src/internal/skinning/prepareRestSphere.ts:32).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts, 'computes rest sphere and pose envelope for dual-quaternion and linear palettes', 'encloses the skin of two joints in a thousand poses, blended by matrices and by dual quaternions', and 'handles empty inputs and resolves smooth vertices and skin weight slopes across scales', call `prepareRestSphere` through the public namespace on 3D triangles, helical clouds, and the empty `count = 0` case (`radius: 0`).

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinContact

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareSkinContact`, `prepareSkinOffsets`, `prepareSkinFolds`, `prepareMeshContact`, `prepareImplicitRegions`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareSkinContact`, `prepareSkinOffsets`, `prepareMeshContact`) was read in full. Method: pure-geometry composition of crease-fairing rest offsets (`@reference` Humanoit umbrella Jacobi passes) and implicit HRBF contact projection (`@reference` Vaillant et al. 2013) without renderer coupling, skipping preparation lazily when `contact`/`strain` or `correctives` are absent (`regions: 0, displacedCount: 0`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts verifies `prepareSkinContact` through the public namespace on unskinned meshes (no-op copy) and skinned pipes with fold correctives across scales `0.1`, `1`, `10` and both LBS and DQS methods.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinHold

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareSkinHold`, `listHeldVertices`, `prepareJointTransforms`, `prepareSkinEvaluation`, `restoreSkinOffset`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareSkinHold`, `listHeldVertices`, `prepareSkinEvaluation`, `restoreSkinOffset`) was read in full. Method: closed-form non-iterative dual-quaternion bulge pullback (`@reference` Kim & Han 2014, *Bulging-free dual quaternion skinning*), pulling vertices back toward bone segments by the power-mean (exponent `1/2`) excess distance beyond rest distance via `restoreSkinOffset` and leaving rest/closer vertices untouched (`0`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts verifies `prepareSkinHold` through the public namespace across scales `0.1`, `1`, `10` and LBS/DQS methods, confirming zero offsets at rest and finite corrections when bent.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinJacobians

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareSkinJacobians`, `prepareSkinEvaluation`, `prepareJointTransforms`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareSkinJacobians`, `prepareSkinEvaluation`, `prepareJointTransforms`) was read in full. Method: exact `3x3` (`9`-entry row-major) linear differential of LBS weighted joint matrices (`12`-float palette) or DQS blended unit rotation (`8`-float real+dual quaternion rows, default influence stride `4`, `@reference` Kavan et al. 2008). Throws `Error` when `mesh.skin === null` or binds exist, and `RangeError` when `out.length < 9 * vertices.length`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts verifies `prepareSkinJacobians` through the public namespace across scales `0.1`, `1`, `10` and LBS/DQS methods, confirming identity at rest plus unskinned and undersized-buffer refusals.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinMesh

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareSkinMesh`, `prepareSkinMeshInto`, `prepareSkinEvaluation`, `prepareJointTransforms`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareSkinMesh`, `prepareSkinMeshInto`, `prepareSkinEvaluation`) was read in full. Method: LBS or DQS (`@reference` Kavan et al. 2008) affine vertex skinning with normalized per-vertex weights (default stride `4`), optional pre-skinning morph targets and corrective rest offsets, returning a fresh `[x, y, z, ...]` array; throws when `mesh.skin === null` or binds exist.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts verifies `prepareSkinMesh` through the public namespace across scales `0.1`, `1`, `10` and LBS/DQS methods, confirming bit-identical parity with `prepareSkinMeshInto` and refusal on unskinned meshes.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinMeshInto

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareSkinMeshInto`, `prepareSkinEvaluation`, `prepareJointTransforms`, `prepareMorphedPositionsBuffer`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareSkinMeshInto`, `prepareSkinEvaluation`, `prepareJointTransforms`) uses LBS with a 12-entry palette row or DQS with an 8-entry row (Kavan et al. 2008). The same blend writes positions at source offsets and optionally the first k row-major 3 by 3 Jacobians in selection order. It accepts a subset and corrective offsets. It throws `Error` for an unskinned mesh and `RangeError` before writing to an undersized position buffer or a matrix buffer with partial or excess rows.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts covers the public writer across scales `0.1`, `1`, `10` and both skinning methods, including unskinned and undersized-buffer errors. src/internal/skinning/prepareSkinJacobians.test.ts compares the optional matrix prefix with the independent Jacobian reader and positions with the five-argument writer on a reordered selection. It checks guard entries, both methods, rest and reversed links, invalid row lengths and recovery after a missing link.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinNormals

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareSkinNormals`, `resolveSmoothVertices`, `prepareSkinEvaluation`, `restoreSkinOffset`, `subtractUnitNormals`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareSkinNormals`, `resolveSmoothVertices`, `prepareSkinEvaluation`, `restoreSkinOffset`, `subtractUnitNormals`) was read in full. Method: area-weighted posed face cross-product unit normal difference (`@reference` three.js vertex normals) with and without corrective offsets across smooth-vertex seam groups, pulled back into rest space through each vertex's `3x3` (`9`-entry) inverse skinning blend (`restoreSkinOffset`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts verifies `prepareSkinNormals` through the public namespace across scales `0.1`, `1`, `10` and LBS/DQS methods on bent pipes with corrective offsets.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinOffsets

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareSkinOffsets`, `prepareSkinFolds`, `prepareSkinEvaluation`, `restoreSkinOffset`, `smoothstep`, `atan2Binary64`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareSkinOffsets`, `prepareSkinFolds`, `restoreSkinOffset`) was read in full. Method: smoothstep-gated axis-bell fold weighting and welded-mesh Jacobi umbrella fairing passes (`@reference` Humanoit crease fairing bells) pulled back to rest offsets through each active node's `3x3` (`9`-entry) skinning blend, leaving rest poses at exact zero and throwing when a swing references a missing bone.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts verifies `prepareSkinOffsets` through the public namespace across scales `0.1`, `1`, `10` and LBS/DQS methods, confirming zero offsets at rest and nonzero fairing offsets under bend.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinSlopes

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareSkinSlopes`, `resolveSmoothVertices`, `resolveSkinRepresentatives`, `resolveMeshPhysicalVertices`, `weldDistance`, `weldPoints`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepareSkinSlopes` (src/skinning/AutoMovieGeometrySkinning.ts:150) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareSkinSlopes`, `resolveSmoothVertices`, `resolveSkinRepresentatives`, `resolveMeshPhysicalVertices`, `weldDistance`, `weldPoints`) was read in full. Method: area-weighted per-triangle barycentric weight gradients grouped by smooth vertex (`prepareSkinSlopes.ts`, citing Tarini, Panozzo and Sorkine-Hornung 2014, *Accurate and Efficient Lighting for Skinned Models*), using Manifold `1e-12` relative weld precision (`weldDistance.ts`) and a 1024-distance spatial hash grid (`weldPoints.ts` with Murmur3 mixing primes `0x9e3779b1`, `0x85ebca6b`, `0xc2b2ae35`). Default influence width `4` matches glTF/skinned-mesh convention. Returns `undefined` when `mesh.skin === null` or all faces have uniform weights.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts, 'handles empty inputs and resolves smooth vertices and skin weight slopes across scales', calls `prepareSkinSlopes` through the public namespace across scales `1e-2`, `1`, `1e2`, verifies analytical `1 / scale` weight gradients, and verifies `undefined` for `skin: null` and uniform-weight meshes.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.resolveSmoothVertices

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`resolveSmoothVertices`, `resolveSkinRepresentatives`, `resolveMeshPhysicalVertices`, `weldDistance`, `weldPoints`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `resolveSmoothVertices` (src/skinning/AutoMovieGeometrySkinning.ts:117) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`resolveSmoothVertices`, `resolveSkinRepresentatives`, `resolveMeshPhysicalVertices`, `weldDistance`, `weldPoints`) was read in full. Method: groups coincident physical vertices (from `resolveMeshPhysicalVertices` / spatial hash `weldPoints` with `weldDistance` Manifold `1e-12` precision) whose unit normals agree within squared distance `weldDistance(1)`. When `normals === null`, returns the identity map `0..count-1` keeping all copies apart.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts, 'handles empty inputs and resolves smooth vertices and skin weight slopes across scales', calls `resolveSmoothVertices` through the public namespace across scales `1e-2`, `1`, `1e2`, showing seam-copy merging, hard-edge separation, and identity mapping when `normals: null`.

- satisfied: true

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.weighBones

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`meshBoneHeat`, `boneHeat`, `solveCoverHeat`, `createMeshRayCaster`, `meshWeldDistance`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`meshBoneHeat`, `boneHeat`, `solveCoverHeat`, `createMeshRayCaster`) was read in full. Method: Baran & Popovic (2007, section 4 eq. 1) cotangent-Laplacian bone-heat diffusion `-Delta w + H w = H p` (Meyer et al. 2003 cotangent weights with `16 * Number.EPSILON` collinear guard, `1/6` vertex area share, `1e-12` Manifold weld visibility tolerance and `4 * eps` cutoff rounding guard), throwing `RangeError` when no bone segments are provided.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts verifies `weighBones` through the public namespace across scales `0.1`, `1`, `10` confirming unit-sum smooth weights and `RangeError` refusal on empty bone sets.

- satisfied: true
