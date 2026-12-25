# src/geometry/solid/AutoMovieGeometrySolidMeshIncidence.ts#AutoMovieGeometrySolidMeshIncidence.walks

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `walks` holds 34 declarations (786 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidMeshIncidence.ts:25 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `walks` holds 34 declarations (786 lines) and was not read in full. 12 of 34 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `8` (src/internal/solid-chart-mesh/orientSolidChart.ts:40), `5` (src/internal/solid-chart-mesh/orientSolidChart.ts:74), `4` (src/internal/solid-chart-mesh/orientSolidChart.ts:75), `1e-135` (src/internal/solid-chart-mesh/orientSolidChart.ts:81) (18 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `walks` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidMeshIncidence.ts:25 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
