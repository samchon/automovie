# src/geometry/surface/AutoMovieGeometryViewSectionReading.ts#AutoMovieGeometryViewSectionReading.evaluate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `evaluate` holds 45 declarations (1013 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/surface/AutoMovieGeometryViewSectionReading.ts:22 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `evaluate` holds 45 declarations (1013 lines) and was not read in full. 3 of 45 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/conic/engineViewSectionReading/evaluate.ts:18), `5` (src/internal/conic/engineConicArcField/read.ts:48), `90` (src/internal/conic/engineConicHermiteField/read.ts:106), `6` (src/internal/conic/engineConicHermiteField/read.ts:116) (54 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `evaluate` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/conic/engineViewSectionReading/evaluate.test.ts). Repair: add a test of src/geometry/surface/AutoMovieGeometryViewSectionReading.ts:22 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewSectionReading.ts#AutoMovieGeometryViewSectionReading.validate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `validate` holds 4 declarations (93 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/surface/AutoMovieGeometryViewSectionReading.ts:11 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `validate` holds 4 declarations (93 lines) and was not read in full. 0 of 4 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/conic/engineViewSectionReading/validate.ts:21). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `validate` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/conic/engineViewSectionReading/validate.test.ts). Repair: add a test of src/geometry/surface/AutoMovieGeometryViewSectionReading.ts:11 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
