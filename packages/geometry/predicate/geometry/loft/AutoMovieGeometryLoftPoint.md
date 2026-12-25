# src/geometry/loft/AutoMovieGeometryLoftPoint.ts#AutoMovieGeometryLoftPoint.phaseSampler

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `phaseSampler` holds 447 declarations (8095 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `phaseSampler` holds 447 declarations (8095 lines) and was not read in full. 24 of 447 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-9` (src/internal/loft/loftChainSampling/admitLayerStation.ts:20), `4` (src/internal/loft/engineLoftSectionBoundary/values.ts:54), `0.5` (src/internal/loft/engineLoftSection/types/weight.ts:55), `30` (src/internal/loft/engineLoftSection/types/weight.ts:63) (276 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `phaseSampler` (src/geometry/loft/AutoMovieGeometryLoftPoint.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/loft/AutoMovieGeometryLoftPoint.ts:51 and name it here.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftPoint.ts#AutoMovieGeometryLoftPoint.point

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `point` holds 486 declarations (9134 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `point` holds 486 declarations (9134 lines) and was not read in full. 24 of 486 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/loft/engineLoftPoint/lazy.ts:79), `5` (src/internal/loft/engineLoftPoint/lazy.ts:80), `1e-9` (src/internal/loft/loftChainSampling/admitLayerStation.ts:20), `6` (src/internal/periodic-bspline/evaluatePeriodicBSpline.ts:19) (276 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 5 test file(s) name `point` (src/geometry/construction/AutoMovieGeometryConstruction.test.ts, src/geometry/loft/AutoMovieGeometryLoftJet.test.ts, src/geometry/loft/AutoMovieGeometryLoftPoint.test.ts and 2 more), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/loft/AutoMovieGeometryLoftPoint.ts:42 and name it here.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftPoint.ts#AutoMovieGeometryLoftPoint.sampler

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `sampler` holds 485 declarations (9122 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `sampler` holds 485 declarations (9122 lines) and was not read in full. 24 of 485 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/loft/engineLoftPoint/lazy.ts:79), `5` (src/internal/loft/engineLoftPoint/lazy.ts:80), `1e-9` (src/internal/loft/loftChainSampling/admitLayerStation.ts:20), `6` (src/internal/periodic-bspline/evaluatePeriodicBSpline.ts:19) (276 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 2 test file(s) name `sampler` (src/geometry/loft/AutoMovieGeometryLoftJet.test.ts, src/geometry/loft/AutoMovieGeometryLoftPoint.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/loft/AutoMovieGeometryLoftPoint.ts:27 and name it here.

- satisfied: false
