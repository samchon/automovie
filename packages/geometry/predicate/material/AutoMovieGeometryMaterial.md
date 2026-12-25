# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.pcg3d

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`pcg3d`, `pcg3d`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `pcg3d` (src/material/AutoMovieGeometryMaterial.ts:29) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`pcg3d`, `pcg3d`) was read in full. Method: Jarzynski and Olano's PCG3D 32-bit integer hash (`src/internal/procedural-material/pcg3d.ts`, citing JCGT 2020) using its published LCG constants `1664525` and `1013904223` and 16-bit xorshift.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/material/AutoMovieGeometryMaterial.test.ts across positive, negative two's-complement, origin, and neighbouring 3D integer triples.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralCells

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `proceduralCells` holds 11 declarations (144 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/material/AutoMovieGeometryMaterial.ts:46 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `proceduralCells` holds 11 declarations (144 lines) and was not read in full. 1 of 11 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4294967296` (src/internal/procedural-material/proceduralCells.ts:27), `0x9e3779b9` (src/internal/procedural-material/proceduralHash.ts:10), `1664525` (src/internal/procedural-material/pcg3d.ts:6), `1013904223` (src/internal/procedural-material/pcg3d.ts:6) (12 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/material/AutoMovieGeometryMaterial.test.ts across lattice feature points and uncrowded midpoints over multiple cells and scales.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralFractal

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `proceduralFractal` holds 7 declarations (148 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/material/AutoMovieGeometryMaterial.ts:64 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `proceduralFractal` holds 7 declarations (148 lines) and was not read in full. 2 of 7 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0x9e3779b9` (src/internal/procedural-material/proceduralNoise.ts:21), `15` (src/internal/procedural-material/proceduralNoise.ts:28), `8` (src/internal/procedural-material/proceduralNoise.ts:32), `4` (src/internal/procedural-material/proceduralNoise.ts:33) (11 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/material/AutoMovieGeometryMaterial.test.ts across 2000 3D points verifying boundedness in `[-1, 1]`.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralFrame

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `proceduralFrame` holds 12 declarations (122 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/material/AutoMovieGeometryMaterial.ts:85 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `proceduralFrame` holds 12 declarations (122 lines) and was not read in full. 2 of 12 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-12` (src/internal/mesh-topology/weldDistance.ts:15), `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6) (8 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/material/AutoMovieGeometryMaterial.test.ts across unrelated axes (`+X`, `+Z`, `-5Z`, and oblique `(3, -4, 12)`), checking unit lengths and mutual orthogonality.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralHash

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`proceduralHash`, `proceduralHash`, `pcg3d`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `proceduralHash` (src/material/AutoMovieGeometryMaterial.ts:96) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`proceduralHash`, `proceduralHash`, `pcg3d`) was read in full. Method: keyed PCG3D lattice hashing (`src/internal/procedural-material/proceduralHash.ts`, citing Jarzynski and Olano 2020) using Knuth's 32-bit golden-ratio salt `0x9e3779b9 = floor(2^32 / phi)`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/material/AutoMovieGeometryMaterial.test.ts across positive, negative, and re-seeded 3D lattice coordinates.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralNoise

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `proceduralNoise` holds 6 declarations (118 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/material/AutoMovieGeometryMaterial.ts:113 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `proceduralNoise` holds 6 declarations (118 lines) and was not read in full. 2 of 6 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0x9e3779b9` (src/internal/procedural-material/proceduralNoise.ts:21), `15` (src/internal/procedural-material/proceduralNoise.ts:28), `8` (src/internal/procedural-material/proceduralNoise.ts:32), `4` (src/internal/procedural-material/proceduralNoise.ts:33) (11 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/material/AutoMovieGeometryMaterial.test.ts checking continuity across lattice cell faces and lattice corner zeros.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralPattern

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `proceduralPattern` holds 53 declarations (731 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/material/AutoMovieGeometryMaterial.ts:129 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `proceduralPattern` holds 53 declarations (731 lines) and was not read in full. 8 of 53 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4294967296` (src/internal/procedural-material/evaluateProceduralPattern.ts:51), `0x9e3779b9` (src/internal/procedural-material/proceduralHash.ts:10), `15` (src/internal/procedural-material/proceduralNoise.ts:28), `8` (src/internal/procedural-material/proceduralNoise.ts:32) (132 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/material/AutoMovieGeometryMaterial.test.ts across arithmetic, length, trigonometric, ramp, constant-clamping, and lattice random pattern nodes.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.proceduralPieceOffset

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `proceduralPieceOffset` holds 5 declarations (76 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/material/AutoMovieGeometryMaterial.ts:143 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `proceduralPieceOffset` holds 5 declarations (76 lines) and was not read in full. 0 of 5 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `48` (src/internal/procedural-material/proceduralPieceOffset.ts:18), `4294967296` (src/internal/procedural-material/proceduralPieceOffset.ts:21), `1664525` (src/internal/procedural-material/pcg3d.ts:6), `1013904223` (src/internal/procedural-material/pcg3d.ts:6) (8 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/material/AutoMovieGeometryMaterial.test.ts across distinct occurrence ids verifying determinism and separation.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.sampleProceduralSurface

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `sampleProceduralSurface` holds 60 declarations (868 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/material/AutoMovieGeometryMaterial.ts:186 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `sampleProceduralSurface` holds 60 declarations (868 lines) and was not read in full. 9 of 60 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `180` (src/internal/procedural-material/samplePoint.ts:23), `48` (src/internal/procedural-material/proceduralPieceOffset.ts:18), `4294967296` (src/internal/procedural-material/proceduralPieceOffset.ts:21), `0x3fe921fb` (src/internal/binary64/binary64Operations/reduceAngle.ts:36) (137 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/material/AutoMovieGeometryMaterial.test.ts across five pattern kinds, multiple scales, seeds, and 4096 3D points.

- satisfied: true

# src/material/AutoMovieGeometryMaterial.ts#AutoMovieGeometryMaterial.wearWeight

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `wearWeight` holds 11 declarations (204 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/material/AutoMovieGeometryMaterial.ts:165 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `wearWeight` holds 11 declarations (204 lines) and was not read in full. 2 of 11 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0.5` (src/internal/procedural-material/wearWeight.ts:24), `4` (src/internal/procedural-material/WEAR_NOISE.ts:6), `0x9e3779b9` (src/internal/procedural-material/proceduralNoise.ts:21), `15` (src/internal/procedural-material/proceduralNoise.ts:28) (12 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/material/AutoMovieGeometryMaterial.test.ts on convex edge wear both beyond `width` (zero weight) and at `0` distance (bounded in `[0, 1]`).

- satisfied: true
