# src/space/AutoMovieGeometryRoutePlan.ts#AutoMovieGeometryRoutePlan.plan

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `plan` holds 390 declarations (12416 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/space/AutoMovieGeometryRoutePlan.ts:33 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `plan` holds 390 declarations (12416 lines) and was not read in full. 48 of 390 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `180` (src/internal/rotation/quaternion/DEG2RAD.ts:2), `1e-12` (src/internal/mesh-topology/weldDistance.ts:15), `8` (src/internal/route-plan/planRoute.ts:108), `4` (src/internal/route-plan/planRoute.ts:112) (264 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `plan` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/route-plan/askRoute.test.ts). Repair: add a test of src/space/AutoMovieGeometryRoutePlan.ts:33 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
