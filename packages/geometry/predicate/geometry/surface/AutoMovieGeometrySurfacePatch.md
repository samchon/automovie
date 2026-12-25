# src/geometry/surface/AutoMovieGeometrySurfacePatch.ts#AutoMovieGeometrySurfacePatch.lay

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `lay` holds 135 declarations (4042 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/surface/AutoMovieGeometrySurfacePatch.ts:25 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `lay` holds 135 declarations (4042 lines) and was not read in full. 20 of 135 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/surface-patch/spanPatchBoundaries.ts:144), `4` (src/internal/surface-patch/layPatch.ts:55), `400` (src/internal/surface-patch/layPatch.ts:37), `20` (src/internal/surface-patch/layPatch.ts:209) (82 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `lay` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/surface-patch/layPatch.test.ts). Repair: add a test of src/geometry/surface/AutoMovieGeometrySurfacePatch.ts:25 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
