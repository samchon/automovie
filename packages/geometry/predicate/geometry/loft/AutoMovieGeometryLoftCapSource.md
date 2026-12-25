# src/geometry/loft/AutoMovieGeometryLoftCapSource.ts#AutoMovieGeometryLoftCapSource.at

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`at`, `at`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `at` (src/geometry/loft/AutoMovieGeometryLoftCapSource.ts:27) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`at`, `at`) was read in full. Method: a lookup of the chain's end stations and retained cap sources; `null` means no cap holds the station. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `at` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/loft/engineLoftCapSource/at.test.ts). Repair: add a test of src/geometry/loft/AutoMovieGeometryLoftCapSource.ts:27 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftCapSource.ts#AutoMovieGeometryLoftCapSource.bounds

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`bounds`, `bounds`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `bounds` (src/geometry/loft/AutoMovieGeometryLoftCapSource.ts:22) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`bounds`, `bounds`) was read in full. Method: a lookup of the chain's end stations and retained cap sources; `null` means no cap holds the station. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `bounds` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/loft/engineLoftCapSource/bounds.test.ts). Repair: add a test of src/geometry/loft/AutoMovieGeometryLoftCapSource.ts:22 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftCapSource.ts#AutoMovieGeometryLoftCapSource.retain

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `retain` holds 15 declarations (456 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/loft/AutoMovieGeometryLoftCapSource.ts:14 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `retain` holds 15 declarations (456 lines) and was not read in full. 1 of 15 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/loft/engineLoftSectionSource/family.ts:20). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `retain` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/loft/engineLoftCapSource/retain.test.ts). Repair: add a test of src/geometry/loft/AutoMovieGeometryLoftCapSource.ts:14 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
