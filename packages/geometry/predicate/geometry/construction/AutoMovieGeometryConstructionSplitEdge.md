# src/geometry/construction/AutoMovieGeometryConstructionSplitEdge.ts#AutoMovieGeometryConstructionSplitEdge.carried

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `carried` holds 81 declarations (1638 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/construction/AutoMovieGeometryConstructionSplitEdge.ts:54 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `carried` holds 81 declarations (1638 lines) and was not read in full. 3 of 81 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `200` (src/internal/solid-construction/invertConstructionRailPhase.ts:38), `4` (src/internal/construction-port/periodicConstructionPortField.ts:45), `256` (src/internal/construction-split/carrySurfaceConstructionSplitEdge.ts:256), `10` (src/internal/unit-step/smootherstep.ts:7) (67 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `carried` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/construction-split/carriedConstructionSplitEdge.test.ts). Repair: add a test of src/geometry/construction/AutoMovieGeometryConstructionSplitEdge.ts:54 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/construction/AutoMovieGeometryConstructionSplitEdge.ts#AutoMovieGeometryConstructionSplitEdge.carrySurface

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `carrySurface` holds 15 declarations (397 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/construction/AutoMovieGeometryConstructionSplitEdge.ts:76 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `carrySurface` holds 15 declarations (397 lines) and was not read in full. 1 of 15 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `256` (src/internal/construction-split/carrySurfaceConstructionSplitEdge.ts:256), `10` (src/internal/unit-step/smootherstep.ts:7), `15` (src/internal/unit-step/smootherstep.ts:7), `6` (src/internal/unit-step/smootherstep.ts:7) (6 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `carrySurface` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/construction-split/carrySurfaceConstructionSplitEdge.test.ts). Repair: add a test of src/geometry/construction/AutoMovieGeometryConstructionSplitEdge.ts:76 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
