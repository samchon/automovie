# src/geometry/solid/AutoMovieGeometrySolidMesh.ts#AutoMovieGeometrySolidMesh.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`create`, `solidMeshCreate`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `create` (src/geometry/solid/AutoMovieGeometrySolidMesh.ts:16) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`create`, `solidMeshCreate`) was read in full. Method: allocation of empty arrays. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `create` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/solid-body/solidBodyMergeReverses.test.ts, src/internal/solid-chart-mesh/fairSolidMesh.test.ts, src/internal/solid-construction/restoreConstructionState.test.ts and 10 more). Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidMesh.ts:16 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidMesh.ts#AutoMovieGeometrySolidMesh.evaluate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `evaluate` holds 4 declarations (66 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidMesh.ts:32 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `evaluate` holds 4 declarations (66 lines) and was not read in full. 0 of 4 declarations carry a citation-like comment. No numeral above 3 was found. The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `evaluate` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidMesh.ts:32 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidMesh.ts#AutoMovieGeometrySolidMesh.face

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `face` holds 323 declarations (10679 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidMesh.ts:24 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `face` holds 323 declarations (10679 lines) and was not read in full. 30 of 323 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0.5` (src/internal/solid-chart-mesh/gridSolidMesh.ts:165), `4` (src/internal/solid-chart-mesh/gridSolidMesh.ts:335), `4096` (src/internal/solid-mesh/solidMeshPlanTriangulate.ts:61), `0.9` (src/internal/solid-chart-mesh/GRID_SOLID_MESH_BEND.ts:22) (111 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `face` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/solid-mesh/solidMeshFace.test.ts). Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidMesh.ts:24 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
