# src/geometry/solid/AutoMovieGeometrySolidBody.ts#AutoMovieGeometrySolidBody.atlas

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `atlas` holds 72 declarations (1594 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidBody.ts:56 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `atlas` holds 72 declarations (1594 lines) and was not read in full. 13 of 72 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/solid-cycle/prepareSolidCycleChart.ts:32), `4` (src/internal/solid-cycle/prepareSolidCycleChart.ts:45), `5` (src/internal/solid-cycle/prepareSolidCycleChart.ts:46), `0xffffffff` (src/internal/solid-cycle/solidCyclePhaseIndex.ts:16) (24 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `atlas` (src/internal/construction-port/constructionPortRealize.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/solid/AutoMovieGeometrySolidBody.ts:56 and name it here.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidBody.ts#AutoMovieGeometrySolidBody.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`create`, `solidBodyCreate`, `solidMeshCreate`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `create` (src/geometry/solid/AutoMovieGeometrySolidBody.ts:41) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`create`, `solidBodyCreate`, `solidMeshCreate`) was read in full. Method: record construction and a test of the face's own cycles. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 2 test file(s) name `create` (src/geometry/solid/AutoMovieGeometrySolidClip.test.ts, src/internal/construction-port/constructionPortRealize.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/solid/AutoMovieGeometrySolidBody.ts:41 and name it here.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidBody.ts#AutoMovieGeometrySolidBody.draw

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `draw` holds 324 declarations (10758 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidBody.ts:70 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `draw` holds 324 declarations (10758 lines) and was not read in full. 30 of 324 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0.5` (src/internal/solid-chart-mesh/gridSolidMesh.ts:165), `4` (src/internal/solid-chart-mesh/gridSolidMesh.ts:335), `4096` (src/internal/solid-mesh/solidMeshPlanTriangulate.ts:61), `0.9` (src/internal/solid-chart-mesh/GRID_SOLID_MESH_BEND.ts:22) (111 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `draw` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/construction-profile/extendProfilePole.test.ts, src/internal/solid-body/solidBodyDraw.test.ts, src/internal/solid-construction/extendConstructionPoleGrid.test.ts). Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidBody.ts:70 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidBody.ts#AutoMovieGeometrySolidBody.ended

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`ended`, `solidBodyEnded`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `ended` (src/geometry/solid/AutoMovieGeometrySolidBody.ts:96) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`ended`, `solidBodyEnded`) was read in full. Method: record construction and a test of the face's own cycles. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `ended` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidBody.ts:96 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidBody.ts#AutoMovieGeometrySolidBody.publish

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `publish` holds 4 declarations (124 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidBody.ts:82 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `publish` holds 4 declarations (124 lines) and was not read in full. 0 of 4 declarations carry a citation-like comment. No numeral above 3 was found. The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `publish` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/solid-body/solidBodyPublish.test.ts). Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidBody.ts:82 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
