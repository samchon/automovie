# src/geometry/curve/AutoMovieGeometryLocalHermiteField64.ts#AutoMovieGeometryLocalHermiteField64.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `prepare` holds 36 declarations (875 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometryLocalHermiteField64.ts:28 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepare` holds 36 declarations (875 lines) and was not read in full. 1 of 36 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/local-hermite-field/prepareLocalHermiteField.ts:68), `64` (src/internal/curve/engineCurve/assertCurve64.ts:27), `32` (src/internal/curve/engineCurve/assertCurve64.ts:88). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `prepare` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/local-hermite-field/prepareLocalHermiteField.test.ts). Repair: add a test of src/geometry/curve/AutoMovieGeometryLocalHermiteField64.ts:28 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
