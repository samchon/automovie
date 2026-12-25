# src/geometry/curve/AutoMovieGeometryPeriodicCubic.ts#AutoMovieGeometryPeriodicCubic.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `create` holds 58 declarations (877 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometryPeriodicCubic.ts:17 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `create` holds 58 declarations (877 lines) and was not read in full. 3 of 58 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/periodic-cubic/createPeriodicCubic.ts:25), `64` (src/internal/periodic-cubic/createPeriodicCubic.ts:28), `4` (src/internal/periodic-cubic/createPeriodicCubic.ts:31), `7` (src/internal/periodic-cubic/periodicCubicAllowance.ts:26) (63 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `create` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/periodic-cubic/createPeriodicCubic.test.ts). Repair: add a test of src/geometry/curve/AutoMovieGeometryPeriodicCubic.ts:17 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
