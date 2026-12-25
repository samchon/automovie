# src/geometry/loft/AutoMovieGeometryLoftChain.ts#AutoMovieGeometryLoftChain.axis

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `axis` holds 218 declarations (2796 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `axis` holds 218 declarations (2796 lines) and was not read in full. 16 of 218 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-9` (src/internal/loft/loftChainSampling/admitLayerStation.ts:20), `1e-12` (src/internal/surface-frame/engineLoftFrame/interpolate.ts:34), `6` (src/internal/interpolation/interpolation/cubicHermiteBasis.ts:19), `4` (src/internal/interpolation/interpolation/cubicHermiteBasis.ts:20) (248 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `axis` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/loft/engineLoftChain/axis.test.ts). Repair: add a test of src/geometry/loft/AutoMovieGeometryLoftChain.ts:135 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftChain.ts#AutoMovieGeometryLoftChain.bracket

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `bracket` holds 6 declarations (120 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/loft/AutoMovieGeometryLoftChain.ts:87 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `bracket` holds 6 declarations (120 lines) and was not read in full. 0 of 6 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-9` (src/internal/loft/loftChainSampling/admitLayerStation.ts:20). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `bracket` (src/geometry/loft/AutoMovieGeometryLoftJet.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/loft/AutoMovieGeometryLoftChain.ts:87 and name it here.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftChain.ts#AutoMovieGeometryLoftChain.center

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`center`, `center`, `width`, `harmonicWidth`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `center` (src/geometry/loft/AutoMovieGeometryLoftChain.ts:170) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`center`, `center`, `width`, `harmonicWidth`) was read in full. Method: a lookup of the chain's poles, end layers or control mean. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `center` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/loft/engineLoftChain/center.test.ts). Repair: add a test of src/geometry/loft/AutoMovieGeometryLoftChain.ts:170 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftChain.ts#AutoMovieGeometryLoftChain.closed

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`closed`, `closed`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `closed` (src/geometry/loft/AutoMovieGeometryLoftChain.ts:36) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`closed`, `closed`) was read in full. Method: a lookup of the chain's poles, end layers or control mean. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `closed` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/loft/AutoMovieGeometryLoftChain.ts:36 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftChain.ts#AutoMovieGeometryLoftChain.coefficients

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `coefficients` holds 85 declarations (1143 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `coefficients` holds 85 declarations (1143 lines) and was not read in full. 4 of 85 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/interpolation/interpolation/cubicHermiteBasis.ts:19), `4` (src/internal/interpolation/interpolation/cubicHermiteBasis.ts:20), `12` (src/internal/interpolation/interpolation/cubicHermiteBasis.ts:24), `1e-9` (src/internal/loft/loftChainSampling/admitLayerStation.ts:20) (94 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `coefficients` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/loft/AutoMovieGeometryLoftChain.ts:63 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftChain.ts#AutoMovieGeometryLoftChain.derivative

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `derivative` holds 85 declarations (1140 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `derivative` holds 85 declarations (1140 lines) and was not read in full. 4 of 85 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/interpolation/interpolation/cubicHermiteBasis.ts:19), `4` (src/internal/interpolation/interpolation/cubicHermiteBasis.ts:20), `12` (src/internal/interpolation/interpolation/cubicHermiteBasis.ts:24), `1e-9` (src/internal/loft/loftChainSampling/admitLayerStation.ts:20) (94 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `derivative` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/loft/AutoMovieGeometryLoftChain.ts:77 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftChain.ts#AutoMovieGeometryLoftChain.frame

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `frame` holds 170 declarations (2139 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/loft/AutoMovieGeometryLoftChain.ts:108 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `frame` holds 170 declarations (2139 lines) and was not read in full. 14 of 170 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-9` (src/internal/loft/loftChainSampling/admitLayerStation.ts:20), `1e-12` (src/internal/surface-frame/engineLoftFrame/interpolate.ts:34), `4` (src/internal/station-hermite/prepareStationHermiteWeights.ts:28), `5` (src/internal/station-hermite/prepareStationHermiteWeights.ts:29) (236 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `frame` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/loft/loftChainSampling/readLoftChainFrame.test.ts). Repair: add a test of src/geometry/loft/AutoMovieGeometryLoftChain.ts:108 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftChain.ts#AutoMovieGeometryLoftChain.lift

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `lift` holds 86 declarations (1157 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `lift` holds 86 declarations (1157 lines) and was not read in full. 4 of 86 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/interpolation/interpolation/cubicHermiteBasis.ts:19), `4` (src/internal/interpolation/interpolation/cubicHermiteBasis.ts:20), `12` (src/internal/interpolation/interpolation/cubicHermiteBasis.ts:24), `1e-9` (src/internal/loft/loftChainSampling/admitLayerStation.ts:20) (94 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `lift` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/loft/loftChainSampling/readLoftChainLift.test.ts). Repair: add a test of src/geometry/loft/AutoMovieGeometryLoftChain.ts:99 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftChain.ts#AutoMovieGeometryLoftChain.local

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `local` holds 176 declarations (2198 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/loft/AutoMovieGeometryLoftChain.ts:182 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `local` holds 176 declarations (2198 lines) and was not read in full. 14 of 176 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-9` (src/internal/loft/loftChainSampling/admitLayerStation.ts:20), `1e-12` (src/internal/surface-frame/engineLoftFrame/interpolate.ts:34), `4` (src/internal/station-hermite/prepareStationHermiteWeights.ts:28), `5` (src/internal/station-hermite/prepareStationHermiteWeights.ts:29) (236 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `local` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/loft/engineLoftChain/local.test.ts). Repair: add a test of src/geometry/loft/AutoMovieGeometryLoftChain.ts:182 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftChain.ts#AutoMovieGeometryLoftChain.placement

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `placement` holds 216 declarations (2782 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `placement` holds 216 declarations (2782 lines) and was not read in full. 16 of 216 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-9` (src/internal/loft/loftChainSampling/admitLayerStation.ts:20), `1e-12` (src/internal/surface-frame/engineLoftFrame/interpolate.ts:34), `6` (src/internal/interpolation/interpolation/cubicHermiteBasis.ts:19), `4` (src/internal/interpolation/interpolation/cubicHermiteBasis.ts:20) (248 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `placement` (src/geometry/loft/AutoMovieGeometryLoftPoint.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/loft/AutoMovieGeometryLoftChain.ts:127 and name it here.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftChain.ts#AutoMovieGeometryLoftChain.ring

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `ring` holds 486 declarations (9151 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `ring` holds 486 declarations (9151 lines) and was not read in full. 24 of 486 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/loft/engineLoftPoint/lazy.ts:79), `5` (src/internal/loft/engineLoftPoint/lazy.ts:80), `1e-9` (src/internal/loft/loftChainSampling/admitLayerStation.ts:20), `6` (src/internal/periodic-bspline/evaluatePeriodicBSpline.ts:19) (276 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 3 test file(s) name `ring` (src/geometry/loft/AutoMovieGeometryLoftPoint.test.ts, src/geometry/loft/AutoMovieGeometryLoftStations.test.ts, src/internal/surface-frame/engineLoftJet/sampler1.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/loft/AutoMovieGeometryLoftChain.ts:197 and name it here.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftChain.ts#AutoMovieGeometryLoftChain.section

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `section` holds 45 declarations (574 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/loft/AutoMovieGeometryLoftChain.ts:156 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `section` holds 45 declarations (574 lines) and was not read in full. 6 of 45 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/periodic-bspline/evaluatePeriodicBSpline.ts:19), `4` (src/internal/periodic-bspline/evaluatePeriodicBSpline.ts:20), `0x3fe921fb` (src/internal/binary64/binary64Operations/reduceAngle.ts:36), `0x413921fb` (src/internal/binary64/binary64Operations/reduceAngle.ts:42) (121 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `section` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/loft/loftChainSampling/readLoftChainSection.test.ts). Repair: add a test of src/geometry/loft/AutoMovieGeometryLoftChain.ts:156 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftChain.ts#AutoMovieGeometryLoftChain.station

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`station`, `station`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `station` (src/geometry/loft/AutoMovieGeometryLoftChain.ts:50) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`station`, `station`) was read in full. Method: a lookup of the chain's poles, end layers or control mean. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `station` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/loft/AutoMovieGeometryLoftChain.ts:50 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
