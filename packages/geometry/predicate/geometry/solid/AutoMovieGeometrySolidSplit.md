# src/geometry/solid/AutoMovieGeometrySolidSplit.ts#AutoMovieGeometrySolidSplit.splitByPlane

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `splitByPlane` holds 211 declarations (5361 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidSplit.ts:51 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `splitByPlane` holds 211 declarations (5361 lines) and was not read in full. 30 of 211 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `16` (src/internal/mesh-inspection/measureMeshPieces.ts:37), `32` (src/internal/mesh-topology/weldPoints.ts:18), `1024` (src/internal/mesh-topology/weldPoints.ts:23), `0x9e3779b1` (src/internal/mesh-topology/weldPoints.ts:30) (101 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `splitByPlane` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/solid-split/solidSplitSplitByPlane.test.ts). Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidSplit.ts:51 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
