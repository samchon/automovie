# src/geometry/mesh/AutoMovieGeometryMeshReduction.ts#AutoMovieGeometryMeshReduction.reduce

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `reduce` holds 62 declarations (2024 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/mesh/AutoMovieGeometryMeshReduction.ts:25 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `reduce` holds 62 declarations (2024 lines) and was not read in full. 15 of 62 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `10` (src/internal/mesh-reduction/fillQuadrics.ts:56), `6` (src/internal/mesh-reduction/readQuadric.ts:21), `7` (src/internal/mesh-reduction/readQuadric.ts:27), `5` (src/internal/mesh-reduction/readQuadric.ts:29) (24 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `reduce` (src/geometry/mesh/AutoMovieGeometryMeshReduction.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/mesh/AutoMovieGeometryMeshReduction.ts:25 and name it here.

- satisfied: false
