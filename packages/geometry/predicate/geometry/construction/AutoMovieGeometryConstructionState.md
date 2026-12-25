# src/geometry/construction/AutoMovieGeometryConstructionState.ts#AutoMovieGeometryConstructionState.restore

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`restore`, `restoreConstructionState`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `restore` (src/geometry/construction/AutoMovieGeometryConstructionState.ts:30) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`restore`, `restoreConstructionState`) was read in full. Method: restoring the recorded list lengths and fields. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `restore` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/solid-construction/restoreConstructionState.test.ts). Repair: add a test of src/geometry/construction/AutoMovieGeometryConstructionState.ts:30 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/construction/AutoMovieGeometryConstructionState.ts#AutoMovieGeometryConstructionState.snap

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `snap` holds 3 declarations (68 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/construction/AutoMovieGeometryConstructionState.ts:18 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `snap` holds 3 declarations (68 lines) and was not read in full. 0 of 3 declarations carry a citation-like comment. No numeral above 3 was found. The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `snap` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/solid-construction/restoreConstructionState.test.ts, src/internal/solid-construction/snapConstructionState.test.ts). Repair: add a test of src/geometry/construction/AutoMovieGeometryConstructionState.ts:18 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
