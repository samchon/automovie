# src/geometry/loft/AutoMovieGeometryLoftParameter.ts#AutoMovieGeometryLoftParameter.centroid

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `centroid` holds 15 declarations (223 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/loft/AutoMovieGeometryLoftParameter.ts:67 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `centroid` holds 15 declarations (223 lines) and was not read in full. 2 of 15 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6), `4` (src/internal/binary64/binary64Operations/powerOfTwo.ts:9) (8 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `centroid` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/surface-frame/engineLoftParameter/centroid.test.ts). Repair: add a test of src/geometry/loft/AutoMovieGeometryLoftParameter.ts:67 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftParameter.ts#AutoMovieGeometryLoftParameter.phases

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `phases` holds 39 declarations (531 lines) and was not read in full. The call path reaches `phases` (src/internal/surface-frame/engineLoftParameter/phases.ts:12), which has a `sagittal` section rule, an anatomical plane made for a torso with arms. 1 more declarations on the path carry such knowledge, among them `anchoredPhases`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `phases` holds 39 declarations (531 lines) and was not read in full. 4 of 39 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-12` (src/internal/surface-frame/engineLoftParameter/anchoredPhases.ts:82), `4` (src/internal/binary64/binary64Operations/atan2Binary64.ts:46), `20` (src/internal/binary64/binary64Operations/atan2Binary64.ts:50), `60` (src/internal/binary64/binary64Operations/atan2Binary64.ts:52) (38 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `phases` (src/geometry/loft/AutoMovieGeometryLoftParameter.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/loft/AutoMovieGeometryLoftParameter.ts:54 and name it here.

- satisfied: false
