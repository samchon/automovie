# src/geometry/construction/AutoMovieGeometryConstructionComposedEnd.ts#AutoMovieGeometryConstructionComposedEnd.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `create` holds 67 declarations (1765 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/construction/AutoMovieGeometryConstructionComposedEnd.ts:40 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `create` holds 67 declarations (1765 lines) and was not read in full. 14 of 67 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `8` (src/internal/construction-split/createConstructionComposedEnd.ts:31), `32` (src/internal/construction-split/createConstructionComposedEnd.ts:132), `1e-12` (src/internal/construction-split/createConstructionComposedEnd.ts:153), `64` (src/internal/construction-split/createConstructionComposedEnd.ts:236) (26 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `create` (src/geometry/construction/AutoMovieGeometryConstructionComposedEnd.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/construction/AutoMovieGeometryConstructionComposedEnd.ts:40 and name it here.

- satisfied: false

# src/geometry/construction/AutoMovieGeometryConstructionComposedEnd.ts#AutoMovieGeometryConstructionComposedEnd.section

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `section` holds 19 declarations (275 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/construction/AutoMovieGeometryConstructionComposedEnd.ts:58 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `section` holds 19 declarations (275 lines) and was not read in full. 1 of 19 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6), `4` (src/internal/binary64/binary64Operations/powerOfTwo.ts:9) (7 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `section` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/construction-split/sectionConstructionComposedEnd.test.ts). Repair: add a test of src/geometry/construction/AutoMovieGeometryConstructionComposedEnd.ts:58 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
