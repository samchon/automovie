# src/populationRuntime/AutoMovieGeometryPopulationRuntime.ts#AutoMovieGeometryPopulationRuntime.populationInventory

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `populationInventory` holds 636 declarations (17449 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/populationRuntime/AutoMovieGeometryPopulationRuntime.ts:39 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `populationInventory` holds 636 declarations (17449 lines) and was not read in full. 63 of 636 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-6` (src/internal/rig-reading/UNIT_TOLERANCE.ts:7), `1_024` (src/populationRuntime/AutoMovieGeometryPopulationChunkSize.ts:5), `0x70616c65` (src/internal/population-runtime/preparePopulationSlot.ts:59), `0x7363616c` (src/internal/population-runtime/preparePopulationSlot.ts:69) (422 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `populationInventory` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/populationRuntime/AutoMovieGeometryPopulationRuntime.ts:39 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/populationRuntime/AutoMovieGeometryPopulationRuntime.ts#AutoMovieGeometryPopulationRuntime.selectInstancePrototype

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `selectInstancePrototype` holds 26 declarations (505 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/populationRuntime/AutoMovieGeometryPopulationRuntime.ts:53 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `selectInstancePrototype` holds 26 declarations (505 lines) and was not read in full. 2 of 26 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0x70726f74` (src/internal/population-runtime/prepareSelectInstancePrototype.ts:74), `1e-6` (src/internal/rig-reading/UNIT_TOLERANCE.ts:7), `2.2250738585072014e-308` (src/internal/binary64/MINIMUM_NORMAL_BINARY64.ts:6), `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4) (20 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `selectInstancePrototype` through the public namespace. Only the declarations it forwards to are named in tests (src/populationRuntime/AutoMovieGeometryPopulationRuntime.test.ts). Repair: add a test of src/populationRuntime/AutoMovieGeometryPopulationRuntime.ts:53 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
