# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.at

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `at` holds 24 declarations (212 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `at` holds 24 declarations (212 lines) and was not read in full. 2 of 24 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `5e-3` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), `0x3e400000` (src/internal/binary64/binary64Operations/asinBinary64.ts:40), `0x3fe00000` (src/internal/binary64/binary64Operations/asinBinary64.ts:41), `0.5` (src/internal/binary64/binary64Operations/asinBinary64.ts:43) (20 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `at` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/curve/engineViewParameter/at.test.ts, src/internal/curve/engineViewParameter/station.test.ts, src/internal/curve/engineViewParameter/transferJet.test.ts). Repair: add a test of src/geometry/surface/AutoMovieGeometryViewParameter.ts:32 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.contains

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure (`contains`, `contains`, `AutoMovieGeometryConstructionRelativeTolerance`) was read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Broken. The call closure (`contains`, `contains`, `AutoMovieGeometryConstructionRelativeTolerance`) was read in full. `AutoMovieGeometryConstructionRelativeTolerance = 5e-3` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14) is chosen and justified only for a 76 mm head half-breadth. Repair: derive the allowance from the rounding of the chained source laws, for any size.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `contains` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/curve/engineViewParameter/contains.test.ts). Repair: add a test of src/geometry/surface/AutoMovieGeometryViewParameter.ts:44 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.inverseJet

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`inverseJet`, `inverseJet`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `inverseJet` (src/geometry/surface/AutoMovieGeometryViewParameter.ts:86) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`inverseJet`, `inverseJet`) was read in full. Method: closed-form derivatives of the square-root parameterizations; `null` outside their domain, as stated. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `inverseJet` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/curve/engineViewParameter/inverseJet.test.ts). Repair: add a test of src/geometry/surface/AutoMovieGeometryViewParameter.ts:86 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.jet

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `jet` holds 40 declarations (396 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/surface/AutoMovieGeometryViewParameter.ts:75 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `jet` holds 40 declarations (396 lines) and was not read in full. 2 of 40 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/curve/engineViewParameter/parameterJetTerms.ts:18), `1.5` (src/internal/curve/engineViewParameter/parameterJetTerms.ts:18), `0x7fffffff` (src/internal/binary64/binary64Operations/powBinary64.ts:79), `0x7ff00000` (src/internal/binary64/binary64Operations/powBinary64.ts:87) (58 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `jet` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/curve/engineViewParameter/jet.test.ts). Repair: add a test of src/geometry/surface/AutoMovieGeometryViewParameter.ts:75 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.jetRepresentable

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `jetRepresentable` holds 40 declarations (404 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/surface/AutoMovieGeometryViewParameter.ts:56 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `jetRepresentable` holds 40 declarations (404 lines) and was not read in full. 2 of 40 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/curve/engineViewParameter/parameterJetTerms.ts:18), `1.5` (src/internal/curve/engineViewParameter/parameterJetTerms.ts:18), `0x7fffffff` (src/internal/binary64/binary64Operations/powBinary64.ts:79), `0x7ff00000` (src/internal/binary64/binary64Operations/powBinary64.ts:87) (58 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `jetRepresentable` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/curve/engineViewParameter/jetRepresentable.test.ts). Repair: add a test of src/geometry/surface/AutoMovieGeometryViewParameter.ts:56 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `prepare` holds 3 declarations (78 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/surface/AutoMovieGeometryViewParameter.ts:19 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepare` holds 3 declarations (78 lines) and was not read in full. 0 of 3 declarations carry a citation-like comment. No numeral above 3 was found. The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `prepare` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/curve/engineViewParameter/prepare.test.ts). Repair: add a test of src/geometry/surface/AutoMovieGeometryViewParameter.ts:19 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.station

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `station` holds 37 declarations (397 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/surface/AutoMovieGeometryViewParameter.ts:64 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `station` holds 37 declarations (397 lines) and was not read in full. 5 of 37 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0x3fe921fb` (src/internal/binary64/binary64Operations/reduceAngle.ts:36), `0x413921fb` (src/internal/binary64/binary64Operations/reduceAngle.ts:42), `0.5` (src/internal/binary64/binary64Operations/reduceAngle.ts:43), `20` (src/internal/binary64/binary64Operations/reduceAngle.ts:48) (120 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `station` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/curve/engineViewParameter/station.test.ts, src/internal/curve/engineViewParameter/transferJet.test.ts). Repair: add a test of src/geometry/surface/AutoMovieGeometryViewParameter.ts:64 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.transferJet

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `transferJet` holds 72 declarations (831 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `transferJet` holds 72 declarations (831 lines) and was not read in full. 4 of 72 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/curve/engineViewParameter/transferJet.ts:38), `1.5` (src/internal/curve/engineViewParameter/parameterJetTerms.ts:18), `5e-3` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), `0x3e400000` (src/internal/binary64/binary64Operations/asinBinary64.ts:40) (74 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `transferJet` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/curve/engineViewParameter/transferJet.test.ts). Repair: add a test of src/geometry/surface/AutoMovieGeometryViewParameter.ts:98 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
