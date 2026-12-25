# src/geometry/solid/AutoMovieGeometrySolidIntersection.ts#AutoMovieGeometrySolidIntersection.trace

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `trace` holds 202 declarations (4494 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidIntersection.ts:78 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `trace` holds 202 declarations (4494 lines) and was not read in full. 15 of 202 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/solid-trace/solidIntersectionTraceCreate.ts:71), `8` (src/internal/solid-trace/solidIntersectionTraceCreate.ts:80), `10` (src/internal/solid-trace/solidIntersectionTraceCreate.ts:342), `64` (src/internal/solid-trace/SOLID_INTERSECTION_WALK_STEPS.ts:1) (229 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `trace` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/solid-trace/solidIntersectionTrace.test.ts). Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidIntersection.ts:78 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
