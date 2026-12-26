# src/geometry/construction/AutoMovieGeometryConstructionSplitSeam.ts#AutoMovieGeometryConstructionSplitSeam.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `create` holds 113 declarations (1660 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/construction/AutoMovieGeometryConstructionSplitSeam.ts:41 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `create` holds 113 declarations (1660 lines) and was not read in full. 9 of 113 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `51.5` (src/internal/construction-split/createConstructionSplitSeam.ts:278), `6` (src/internal/interpolation/interpolation/cubicHermiteBasis.ts:19), `4` (src/internal/interpolation/interpolation/cubicHermiteBasis.ts:20), `12` (src/internal/interpolation/interpolation/cubicHermiteBasis.ts:24) (184 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `create` (src/geometry/construction/AutoMovieGeometryConstructionSplitSeam.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/construction/AutoMovieGeometryConstructionSplitSeam.ts:41 and name it here.

- satisfied: false

# src/geometry/construction/AutoMovieGeometryConstructionSplitSeam.ts#AutoMovieGeometryConstructionSplitSeam.straight

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `straight` holds 24 declarations (329 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/construction/AutoMovieGeometryConstructionSplitSeam.ts:62 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `straight` holds 24 declarations (329 lines) and was not read in full. 1 of 24 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6), `4` (src/internal/binary64/binary64Operations/powerOfTwo.ts:9) (7 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `straight` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/construction-split/straightConstructionSplitSeam.test.ts). Repair: add a test of src/geometry/construction/AutoMovieGeometryConstructionSplitSeam.ts:62 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
