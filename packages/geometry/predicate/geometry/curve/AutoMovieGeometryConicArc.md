# src/geometry/curve/AutoMovieGeometryConicArc.ts#AutoMovieGeometryConicArc.curvature

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `curvature` holds 33 declarations (234 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometryConicArc.ts:17 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `curvature` holds 33 declarations (234 lines) and was not read in full. 2 of 33 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0x00100000` (src/internal/binary64/binary64Operations/logBinary64.ts:39), `54` (src/internal/binary64/binary64Operations/logBinary64.ts:40), `20` (src/internal/binary64/binary64Operations/logBinary64.ts:44), `1023` (src/internal/binary64/binary64Operations/logBinary64.ts:44) (39 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `curvature` (src/geometry/loft/AutoMovieGeometryLoftSectionSource.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/curve/AutoMovieGeometryConicArc.ts:17 and name it here.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryConicArc.ts#AutoMovieGeometryConicArc.guide

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `guide` holds 60 declarations (615 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometryConicArc.ts:35 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `guide` holds 60 declarations (615 lines) and was not read in full. 5 of 60 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/conic/engineConicArc/interiorGuide.ts:21), `0x00100000` (src/internal/binary64/binary64Operations/logBinary64.ts:39), `54` (src/internal/binary64/binary64Operations/logBinary64.ts:40), `20` (src/internal/binary64/binary64Operations/logBinary64.ts:44) (70 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `guide` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/conic/engineConicArc/guide.test.ts). Repair: add a test of src/geometry/curve/AutoMovieGeometryConicArc.ts:35 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryConicArc.ts#AutoMovieGeometryConicArc.locate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `locate` holds 95 declarations (1113 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometryConicArc.ts:79 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `locate` holds 95 declarations (1113 lines) and was not read in full. 11 of 95 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/conic/engineConicArc/locate.ts:60), `0x00100000` (src/internal/binary64/binary64Operations/logBinary64.ts:39), `54` (src/internal/binary64/binary64Operations/logBinary64.ts:40), `20` (src/internal/binary64/binary64Operations/logBinary64.ts:44) (183 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `locate` (src/geometry/curve/AutoMovieGeometryConicHermiteField.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/curve/AutoMovieGeometryConicArc.ts:79 and name it here.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryConicArc.ts#AutoMovieGeometryConicArc.parameter

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `parameter` holds 71 declarations (679 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometryConicArc.ts:22 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `parameter` holds 71 declarations (679 lines) and was not read in full. 9 of 71 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0x3fe921fb` (src/internal/binary64/binary64Operations/reduceAngle.ts:36), `0x413921fb` (src/internal/binary64/binary64Operations/reduceAngle.ts:42), `0.5` (src/internal/binary64/binary64Operations/reduceAngle.ts:43), `20` (src/internal/binary64/binary64Operations/reduceAngle.ts:48) (156 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `parameter` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/conic/engineConicArc/parameter.test.ts). Repair: add a test of src/geometry/curve/AutoMovieGeometryConicArc.ts:22 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryConicArc.ts#AutoMovieGeometryConicArc.point

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `point` holds 45 declarations (506 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometryConicArc.ts:89 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `point` holds 45 declarations (506 lines) and was not read in full. 7 of 45 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0x3fe921fb` (src/internal/binary64/binary64Operations/reduceAngle.ts:36), `0x413921fb` (src/internal/binary64/binary64Operations/reduceAngle.ts:42), `0.5` (src/internal/binary64/binary64Operations/reduceAngle.ts:43), `20` (src/internal/binary64/binary64Operations/reduceAngle.ts:48) (123 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `point` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/conic/engineConicArc/point.test.ts). Repair: add a test of src/geometry/curve/AutoMovieGeometryConicArc.ts:89 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryConicArc.ts#AutoMovieGeometryConicArc.polar

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `polar` holds 9 declarations (121 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometryConicArc.ts:67 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `polar` holds 9 declarations (121 lines) and was not read in full. 1 of 9 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/conic/engineConicArc/polar.ts:39), `5` (src/internal/conic/engineConicArc/polar.ts:40), `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5) (8 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `polar` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/conic/engineConicArc/polar.test.ts). Repair: add a test of src/geometry/curve/AutoMovieGeometryConicArc.ts:67 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryConicArc.ts#AutoMovieGeometryConicArc.radius

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `radius` holds 97 declarations (1141 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometryConicArc.ts:52 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `radius` holds 97 declarations (1141 lines) and was not read in full. 11 of 97 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/conic/engineConicArc/locate.ts:60), `0x00100000` (src/internal/binary64/binary64Operations/logBinary64.ts:39), `54` (src/internal/binary64/binary64Operations/logBinary64.ts:40), `20` (src/internal/binary64/binary64Operations/logBinary64.ts:44) (183 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `radius` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/conic/engineConicArc/radius.test.ts). Repair: add a test of src/geometry/curve/AutoMovieGeometryConicArc.ts:52 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryConicArc.ts#AutoMovieGeometryConicArc.speed

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `speed` holds 9 declarations (75 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometryConicArc.ts:74 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `speed` holds 9 declarations (75 lines) and was not read in full. 1 of 9 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6), `4` (src/internal/binary64/binary64Operations/powerOfTwo.ts:9) (7 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `speed` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/conic/engineConicArc/speed.test.ts). Repair: add a test of src/geometry/curve/AutoMovieGeometryConicArc.ts:74 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryConicArc.ts#AutoMovieGeometryConicArc.value

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `value` holds 76 declarations (815 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometryConicArc.ts:99 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `value` holds 76 declarations (815 lines) and was not read in full. 9 of 76 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6), `0x00100000` (src/internal/binary64/binary64Operations/logBinary64.ts:39) (156 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `value` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/conic/engineConicArc/value.test.ts). Repair: add a test of src/geometry/curve/AutoMovieGeometryConicArc.ts:99 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
