# src/geometry/solid/AutoMovieGeometrySolidFoot.ts#AutoMovieGeometrySolidFoot.of

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `of` holds 24 declarations (397 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidFoot.ts:42 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `of` holds 24 declarations (397 lines) and was not read in full. 2 of 24 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `20` (src/internal/solid-join/solidFootOf.ts:87), `60` (src/internal/solid-join/SOLID_FOOT_STEPS.ts:1), `4` (src/internal/solid-trace/solidDomainJet.ts:34), `5` (src/internal/solid-trace/solidDomainJet.ts:35) (10 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `of` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/solid-join/solidFootOf.test.ts). Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidFoot.ts:42 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
