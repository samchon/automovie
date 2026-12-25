# src/geometry/curve/AutoMovieGeometryConicHermite.ts#AutoMovieGeometryConicHermite.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `create` holds 54 declarations (566 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometryConicHermite.ts:40 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `create` holds 54 declarations (566 lines) and was not read in full. 4 of 54 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-7` (src/internal/conic/engineConicPreparation/end.ts:44), `4` (src/internal/conic/engineConicPreparation/end.ts:47), `0x00100000` (src/internal/binary64/binary64Operations/logBinary64.ts:39), `54` (src/internal/binary64/binary64Operations/logBinary64.ts:40) (68 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `create` (src/geometry/curve/AutoMovieGeometryConicHermiteField.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/curve/AutoMovieGeometryConicHermite.ts:40 and name it here.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryConicHermite.ts#AutoMovieGeometryConicHermite.jet

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `jet` holds 39 declarations (404 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometryConicHermite.ts:61 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `jet` holds 39 declarations (404 lines) and was not read in full. 2 of 39 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/conic/engineConicHermite/jet.ts:12), `18` (src/internal/conic/engineConicHermite/jet.ts:13), `12` (src/internal/conic/engineConicHermite/jet.ts:13), `4` (src/internal/conic/engineConicHermite/jet.ts:22) (60 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `jet` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/conic/engineConicHermite/jet.test.ts, src/internal/conic/engineConicHermiteField/ray.test.ts, src/internal/conic/engineConicPreparation/end.test.ts). Repair: add a test of src/geometry/curve/AutoMovieGeometryConicHermite.ts:61 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryConicHermite.ts#AutoMovieGeometryConicHermite.locate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `locate` holds 102 declarations (1200 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometryConicHermite.ts:82 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `locate` holds 102 declarations (1200 lines) and was not read in full. 7 of 102 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `62.5` (src/internal/conic/engineConicHermite/locateReading.ts:92), `128` (src/internal/conic/engineConicHermite/locateReading.ts:105), `4` (src/internal/conic/engineConicHermiteField/ray.ts:44), `0x00100000` (src/internal/binary64/binary64Operations/logBinary64.ts:39) (116 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `locate` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/conic/engineConicHermite/locate.test.ts). Repair: add a test of src/geometry/curve/AutoMovieGeometryConicHermite.ts:82 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryConicHermite.ts#AutoMovieGeometryConicHermite.point

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `point` holds 92 declarations (965 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometryConicHermite.ts:90 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `point` holds 92 declarations (965 lines) and was not read in full. 6 of 92 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `62.5` (src/internal/conic/engineConicHermite/locateReading.ts:92), `128` (src/internal/conic/engineConicHermite/locateReading.ts:105), `0x00100000` (src/internal/binary64/binary64Operations/logBinary64.ts:39), `54` (src/internal/binary64/binary64Operations/logBinary64.ts:40) (113 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `point` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/conic/engineConicHermite/point.test.ts). Repair: add a test of src/geometry/curve/AutoMovieGeometryConicHermite.ts:90 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryConicHermite.ts#AutoMovieGeometryConicHermite.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `prepare` holds 26 declarations (358 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometryConicHermite.ts:50 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepare` holds 26 declarations (358 lines) and was not read in full. 2 of 26 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-7` (src/internal/conic/engineConicPreparation/end.ts:44), `4` (src/internal/conic/engineConicPreparation/end.ts:47), `20` (src/internal/binary64/binary64Operations/atan2Binary64.ts:50), `60` (src/internal/binary64/binary64Operations/atan2Binary64.ts:52) (33 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `prepare` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/conic/engineConicHermite/prepare.test.ts, src/internal/conic/engineConicHermiteField/read.test.ts, src/internal/conic/engineViewConic/projectedPatch.test.ts and 1 more). Repair: add a test of src/geometry/curve/AutoMovieGeometryConicHermite.ts:50 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryConicHermite.ts#AutoMovieGeometryConicHermite.radius

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `radius` holds 104 declarations (1229 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometryConicHermite.ts:74 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `radius` holds 104 declarations (1229 lines) and was not read in full. 7 of 104 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `62.5` (src/internal/conic/engineConicHermite/locateReading.ts:92), `128` (src/internal/conic/engineConicHermite/locateReading.ts:105), `4` (src/internal/conic/engineConicHermiteField/ray.ts:44), `0x00100000` (src/internal/binary64/binary64Operations/logBinary64.ts:39) (116 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `radius` (src/geometry/curve/AutoMovieGeometryConicHermiteField.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/curve/AutoMovieGeometryConicHermite.ts:74 and name it here.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryConicHermite.ts#AutoMovieGeometryConicHermite.value

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `value` holds 99 declarations (1068 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometryConicHermite.ts:98 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `value` holds 99 declarations (1068 lines) and was not read in full. 7 of 99 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `62.5` (src/internal/conic/engineConicHermite/locateReading.ts:92), `128` (src/internal/conic/engineConicHermite/locateReading.ts:105), `0x00100000` (src/internal/binary64/binary64Operations/logBinary64.ts:39), `54` (src/internal/binary64/binary64Operations/logBinary64.ts:40) (116 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `value` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/conic/engineConicHermite/value.test.ts). Repair: add a test of src/geometry/curve/AutoMovieGeometryConicHermite.ts:98 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
