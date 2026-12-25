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

Unproven. The call closure of `prepareSkinContact` holds 282 declarations (14722 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/skinning/AutoMovieGeometrySkinning.ts:239 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepareSkinContact` holds 282 declarations (14722 lines) and was not read in full. 43 of 282 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/skinning/prepareSkinFolds.ts:300), `9` (src/internal/skinning/prepareSkinFolds.ts:335), `5` (src/internal/implicit-surface/prepareMeshContact.ts:581), `6` (src/internal/implicit-surface/prepareMeshContact.ts:582) (140 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `prepareSkinContact` (src/skinning/AutoMovieGeometrySkinning.envelopeContact.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/skinning/AutoMovieGeometrySkinning.ts:239 and name it here.

- satisfied: false

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinHold

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `prepareSkinHold` holds 105 declarations (2675 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/skinning/AutoMovieGeometrySkinning.ts:169 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepareSkinHold` holds 105 declarations (2675 lines) and was not read in full. 11 of 105 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/skinning/prepareSkinHold.ts:44), `9` (src/internal/skinning/prepareSkinHold.ts:88), `6` (src/internal/skinning/prepareSkinHold.ts:140), `5` (src/internal/skinning/prepareSkinHold.ts:143) (103 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `prepareSkinHold` (packages/human/src/internal/body-correctives/prepareSwingTargets.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/skinning/AutoMovieGeometrySkinning.ts:169 and name it here.

- satisfied: false

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinJacobians

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `prepareSkinJacobians` holds 101 declarations (2487 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/skinning/AutoMovieGeometrySkinning.ts:133 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepareSkinJacobians` holds 101 declarations (2487 lines) and was not read in full. 10 of 101 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `9` (src/internal/skinning/prepareSkinJacobians.ts:37), `4` (src/internal/skinning/prepareSkinEvaluation.ts:48), `12` (src/internal/skinning/prepareSkinEvaluation.ts:64), `8` (src/internal/skinning/prepareSkinEvaluation.ts:67) (101 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `prepareSkinJacobians` (packages/render/src/internal/skeletal-pose/prepareModelSkinDrawingCorrectives.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/skinning/AutoMovieGeometrySkinning.ts:133 and name it here.

- satisfied: false

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinMesh

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `prepareSkinMesh` holds 102 declarations (2509 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/skinning/AutoMovieGeometrySkinning.ts:33 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepareSkinMesh` holds 102 declarations (2509 lines) and was not read in full. 10 of 102 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/skinning/prepareSkinEvaluation.ts:48), `12` (src/internal/skinning/prepareSkinEvaluation.ts:64), `8` (src/internal/skinning/prepareSkinEvaluation.ts:67), `5` (src/internal/skinning/prepareSkinEvaluation.ts:103) (101 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `prepareSkinMesh` (packages/exchange/src/internal/delivery/gltf/exportSkin.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/skinning/AutoMovieGeometrySkinning.ts:33 and name it here.

- satisfied: false

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinMeshInto

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `prepareSkinMeshInto` holds 101 declarations (2496 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/skinning/AutoMovieGeometrySkinning.ts:48 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepareSkinMeshInto` holds 101 declarations (2496 lines) and was not read in full. 10 of 101 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/skinning/prepareSkinEvaluation.ts:48), `12` (src/internal/skinning/prepareSkinEvaluation.ts:64), `8` (src/internal/skinning/prepareSkinEvaluation.ts:67), `5` (src/internal/skinning/prepareSkinEvaluation.ts:103) (101 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 9 test file(s) name `prepareSkinMeshInto` (packages/human/src/internal/eye-rig/deriveHumanLidRig.test.ts, packages/human/src/internal/self-contact/prepareHumanImplicitContact.test.ts, packages/human/src/internal/skin-rig/prepareHumanJawPose.test.ts and 6 more), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/skinning/AutoMovieGeometrySkinning.ts:48 and name it here.

- satisfied: false

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinNormals

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `prepareSkinNormals` holds 118 declarations (2992 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/skinning/AutoMovieGeometrySkinning.ts:98 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepareSkinNormals` holds 118 declarations (2992 lines) and was not read in full. 11 of 118 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `9` (src/internal/skinning/prepareSkinNormals.ts:92), `4` (src/internal/skinning/prepareSkinEvaluation.ts:48), `12` (src/internal/skinning/prepareSkinEvaluation.ts:64), `8` (src/internal/skinning/prepareSkinEvaluation.ts:67) (107 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `prepareSkinNormals` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/skinning/prepareSkinNormals.test.ts). Repair: add a test of src/skinning/AutoMovieGeometrySkinning.ts:98 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/skinning/AutoMovieGeometrySkinning.ts#AutoMovieGeometrySkinning.prepareSkinOffsets

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `prepareSkinOffsets` holds 100 declarations (2447 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/skinning/AutoMovieGeometrySkinning.ts:72 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepareSkinOffsets` holds 100 declarations (2447 lines) and was not read in full. 10 of 100 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/skinning/prepareSkinFolds.ts:300), `9` (src/internal/skinning/prepareSkinFolds.ts:335), `12` (src/internal/skinning/prepareSkinEvaluation.ts:64), `8` (src/internal/skinning/prepareSkinEvaluation.ts:67) (101 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `prepareSkinOffsets` (packages/human/src/internal/body-correctives/prepareSwingTargets.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/skinning/AutoMovieGeometrySkinning.ts:72 and name it here.

- satisfied: false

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

Unproven. The call closure of `weighBones` holds 172 declarations (8345 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/skinning/AutoMovieGeometrySkinning.ts:225 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `weighBones` holds 172 declarations (8345 lines) and was not read in full. 28 of 172 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `16` (src/internal/model-skin/boneHeat.ts:78), `6` (src/internal/model-skin/boneHeat.ts:79), `4` (src/internal/model-skin/boneHeat.ts:208), `1e-12` (src/internal/mesh-topology/weldDistance.ts:15) (111 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 2 test file(s) name `weighBones` (src/internal/model-skin/boneHeat.test.ts, packages/human/src/internal/skin-weights/weighSkinRows.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/skinning/AutoMovieGeometrySkinning.ts:225 and name it here.

- satisfied: false
