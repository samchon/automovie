# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.pcg3d

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`pcg3d`, `pcg3d`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `pcg3d` (src/material/AutoMovieGeometryMaterial.ts:29) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Broken. The call closure (`pcg3d`, `pcg3d`) was read in full. PCG3D is named, but no work is cited for it or for the constants 1664525 and 1013904223 (src/internal/procedural-material/pcg3d.ts:1). Repair: add `@reference` to the published hash and say the constants are its.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `pcg3d` (src/material/AutoMovieGeometryMaterial.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/material/AutoMovieGeometryMaterial.ts:29 and name it here.

- satisfied: false

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralCells

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `proceduralCells` holds 11 declarations (144 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/material/AutoMovieGeometryMaterial.ts:46 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `proceduralCells` holds 11 declarations (144 lines) and was not read in full. 1 of 11 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4294967296` (src/internal/procedural-material/proceduralCells.ts:27), `0x9e3779b9` (src/internal/procedural-material/proceduralHash.ts:10), `1664525` (src/internal/procedural-material/pcg3d.ts:6), `1013904223` (src/internal/procedural-material/pcg3d.ts:6) (12 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `proceduralCells` (src/material/AutoMovieGeometryMaterial.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/material/AutoMovieGeometryMaterial.ts:46 and name it here.

- satisfied: false

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralFractal

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `proceduralFractal` holds 7 declarations (148 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/material/AutoMovieGeometryMaterial.ts:64 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `proceduralFractal` holds 7 declarations (148 lines) and was not read in full. 2 of 7 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0x9e3779b9` (src/internal/procedural-material/proceduralNoise.ts:21), `15` (src/internal/procedural-material/proceduralNoise.ts:28), `8` (src/internal/procedural-material/proceduralNoise.ts:32), `4` (src/internal/procedural-material/proceduralNoise.ts:33) (11 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `proceduralFractal` (src/material/AutoMovieGeometryMaterial.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/material/AutoMovieGeometryMaterial.ts:64 and name it here.

- satisfied: false

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralFrame

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `proceduralFrame` holds 12 declarations (122 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/material/AutoMovieGeometryMaterial.ts:85 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `proceduralFrame` holds 12 declarations (122 lines) and was not read in full. 2 of 12 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-12` (src/internal/mesh-topology/weldDistance.ts:15), `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6) (8 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `proceduralFrame` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/material/AutoMovieGeometryMaterial.ts:85 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralHash

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`proceduralHash`, `proceduralHash`, `pcg3d`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `proceduralHash` (src/material/AutoMovieGeometryMaterial.ts:96) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Broken. The call closure (`proceduralHash`, `proceduralHash`, `pcg3d`) was read in full. The salt word `0x9e3779b9` (src/internal/procedural-material/proceduralHash.ts:3) has no stated origin, and PCG3D cites no work. Repair: state the constant's origin and add `@reference` to the hash.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `proceduralHash` (src/material/AutoMovieGeometryMaterial.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/material/AutoMovieGeometryMaterial.ts:96 and name it here.

- satisfied: false

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralNoise

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `proceduralNoise` holds 6 declarations (118 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/material/AutoMovieGeometryMaterial.ts:113 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `proceduralNoise` holds 6 declarations (118 lines) and was not read in full. 2 of 6 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0x9e3779b9` (src/internal/procedural-material/proceduralNoise.ts:21), `15` (src/internal/procedural-material/proceduralNoise.ts:28), `8` (src/internal/procedural-material/proceduralNoise.ts:32), `4` (src/internal/procedural-material/proceduralNoise.ts:33) (11 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `proceduralNoise` (src/material/AutoMovieGeometryMaterial.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/material/AutoMovieGeometryMaterial.ts:113 and name it here.

- satisfied: false

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralPattern

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `proceduralPattern` holds 53 declarations (731 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/material/AutoMovieGeometryMaterial.ts:129 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `proceduralPattern` holds 53 declarations (731 lines) and was not read in full. 8 of 53 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4294967296` (src/internal/procedural-material/evaluateProceduralPattern.ts:51), `0x9e3779b9` (src/internal/procedural-material/proceduralHash.ts:10), `15` (src/internal/procedural-material/proceduralNoise.ts:28), `8` (src/internal/procedural-material/proceduralNoise.ts:32) (132 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 2 test file(s) name `proceduralPattern` (src/material/AutoMovieGeometryMaterial.test.ts, packages/render/src/internal/material-textures/buildRenderMaterial.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/material/AutoMovieGeometryMaterial.ts:129 and name it here.

- satisfied: false

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralPieceOffset

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `proceduralPieceOffset` holds 5 declarations (76 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/material/AutoMovieGeometryMaterial.ts:143 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `proceduralPieceOffset` holds 5 declarations (76 lines) and was not read in full. 0 of 5 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `48` (src/internal/procedural-material/proceduralPieceOffset.ts:18), `4294967296` (src/internal/procedural-material/proceduralPieceOffset.ts:21), `1664525` (src/internal/procedural-material/pcg3d.ts:6), `1013904223` (src/internal/procedural-material/pcg3d.ts:6) (8 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `proceduralPieceOffset` (packages/render/src/internal/surface-shaders/applyProceduralSurfaceShading.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/material/AutoMovieGeometryMaterial.ts:143 and name it here.

- satisfied: false

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.sampleProceduralSurface

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `sampleProceduralSurface` holds 60 declarations (868 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/material/AutoMovieGeometryMaterial.ts:186 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `sampleProceduralSurface` holds 60 declarations (868 lines) and was not read in full. 9 of 60 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `180` (src/internal/procedural-material/samplePoint.ts:23), `48` (src/internal/procedural-material/proceduralPieceOffset.ts:18), `4294967296` (src/internal/procedural-material/proceduralPieceOffset.ts:21), `0x3fe921fb` (src/internal/binary64/binary64Operations/reduceAngle.ts:36) (137 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 3 test file(s) name `sampleProceduralSurface` (src/material/AutoMovieGeometryMaterial.test.ts, packages/render/src/internal/material-textures/buildRenderMaterial.test.ts, packages/render/src/internal/scene-assembly/buildSceneModel.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/material/AutoMovieGeometryMaterial.ts:186 and name it here.

- satisfied: false

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.wearWeight

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `wearWeight` holds 11 declarations (204 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/material/AutoMovieGeometryMaterial.ts:165 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `wearWeight` holds 11 declarations (204 lines) and was not read in full. 2 of 11 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0.5` (src/internal/procedural-material/wearWeight.ts:24), `4` (src/internal/procedural-material/WEAR_NOISE.ts:6), `0x9e3779b9` (src/internal/procedural-material/proceduralNoise.ts:21), `15` (src/internal/procedural-material/proceduralNoise.ts:28) (12 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `wearWeight` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/material/AutoMovieGeometryMaterial.ts:165 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
