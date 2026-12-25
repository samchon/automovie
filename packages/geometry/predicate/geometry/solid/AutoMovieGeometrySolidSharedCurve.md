# src/geometry/solid/AutoMovieGeometrySolidSharedCurve.ts#AutoMovieGeometrySolidSharedCurve.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `create` holds 68 declarations (1325 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidSharedCurve.ts:62 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `create` holds 68 declarations (1325 lines) and was not read in full. 4 of 68 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/solid-join/solidSharedCurveCreate.ts:50), `8` (src/internal/solid-join/solidSharedCurveCreate.ts:220), `10` (src/internal/solid-join/solidSharedCurveCreate.ts:350), `1e-12` (src/internal/solid-join/SOLID_SHARED_CURVE_ROUNDING.ts:1) (30 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `create` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/solid-join/solidSharedCurveCreate.test.ts). Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidSharedCurve.ts:62 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
