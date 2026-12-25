# src/geometry/solid/AutoMovieGeometrySolidChain.ts#AutoMovieGeometrySolidChain.framed

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `framed` holds 200 declarations (3507 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `framed` holds 200 declarations (3507 lines) and was not read in full. 9 of 200 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/loft/loftSeamSpline/readLoftSeamCurvatures.ts:32), `1e-6` (src/internal/loft/engineLoftContract/SPLINE_GAP_SHARE.ts:2), `4` (src/internal/station-hermite/unflattenSectionFrame.ts:9), `5` (src/internal/station-hermite/unflattenSectionFrame.ts:9) (121 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `framed` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidChain.ts:54 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidChain.ts#AutoMovieGeometrySolidChain.surface

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `surface` holds 670 declarations (14996 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `surface` holds 670 declarations (14996 lines) and was not read in full. 24 of 670 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `8` (src/internal/solid-join/solidChainSurface.ts:101), `4` (src/internal/surface-frame/engineLoftJet/prepareSampler1.ts:78), `5` (src/internal/surface-frame/engineLoftJet/prepareSampler1.ts:78), `6` (src/internal/surface-frame/engineLoftJet/prepareSampler1.ts:79) (303 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `surface` (src/internal/construction-split/constructionSplitRealizeRailOf.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/solid/AutoMovieGeometrySolidChain.ts:70 and name it here.

- satisfied: false
