# src/geometry/solid/AutoMovieGeometrySolidBlend.ts#AutoMovieGeometrySolidBlend.basis

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `basis` holds 3 declarations (65 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidBlend.ts:50 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `basis` holds 3 declarations (65 lines) and was not read in full. 0 of 3 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `60` (src/internal/interpolation/interpolation/quinticHermiteBasis.ts:18), `180` (src/internal/interpolation/interpolation/quinticHermiteBasis.ts:18), `120` (src/internal/interpolation/interpolation/quinticHermiteBasis.ts:18), `36` (src/internal/interpolation/interpolation/quinticHermiteBasis.ts:19) (23 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `basis` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/solid-join/solidBlendBasis.test.ts). Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidBlend.ts:50 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidBlend.ts#AutoMovieGeometrySolidBlend.jet

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `jet` holds 7 declarations (127 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidBlend.ts:34 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `jet` holds 7 declarations (127 lines) and was not read in full. 0 of 7 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/solid-join/solidBlendJet.ts:19), `5` (src/internal/solid-join/solidBlendJet.ts:20), `60` (src/internal/interpolation/interpolation/quinticHermiteBasis.ts:18), `180` (src/internal/interpolation/interpolation/quinticHermiteBasis.ts:18) (24 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `jet` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/solid-join/solidBlendJet.test.ts). Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidBlend.ts:34 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
