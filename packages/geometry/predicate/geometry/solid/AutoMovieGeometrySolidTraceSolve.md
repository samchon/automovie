# src/geometry/solid/AutoMovieGeometrySolidTraceSolve.ts#AutoMovieGeometrySolidTraceSolve.advance

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `advance` holds 66 declarations (1780 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidTraceSolve.ts:286 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `advance` holds 66 declarations (1780 lines) and was not read in full. 5 of 66 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1024` (src/internal/solid-trace/solidTraceSolveAdvance.ts:37), `0.25` (src/internal/solid-trace/solidTraceSolveAdvance.ts:77), `10` (src/internal/solid-trace/solidTraceSolveAdvance.ts:77), `8` (src/internal/solid-trace/solidTraceSolveAdvance.ts:97) (43 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `advance` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/solid-trace/solidTraceSolveAdvance.test.ts). Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidTraceSolve.ts:286 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidTraceSolve.ts#AutoMovieGeometrySolidTraceSolve.shifted

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`shifted`, `solidTraceSolveShifted`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `shifted` (src/geometry/solid/AutoMovieGeometrySolidTraceSolve.ts:316) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`shifted`, `solidTraceSolveShifted`) was read in full. Method: addition of the given turns. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `shifted` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidTraceSolve.ts:316 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidTraceSolve.ts#AutoMovieGeometrySolidTraceSolve.solve

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `solve` holds 64 declarations (1654 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidTraceSolve.ts:237 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `solve` holds 64 declarations (1654 lines) and was not read in full. 5 of 64 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/solid-trace/SOLID_TRACE_SOLVE_SWITCHES.ts:1), `20` (src/internal/solid-trace/solidTraceSolveSolveOn.ts:81), `40` (src/internal/solid-trace/SOLID_TRACE_SOLVE_STEPS.ts:1), `5` (src/internal/solid-trace/solidTraceSolveSolveOn.ts:435) (40 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `solve` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/solid-trace/solidTraceSolveAdvance.test.ts, src/internal/solid-trace/solidTraceSolveSolve.test.ts). Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidTraceSolve.ts:237 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
