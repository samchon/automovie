# src/geometry/surface/AutoMovieGeometrySeamStation.ts#AutoMovieGeometrySeamStation.continuous

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `continuous` holds 188 declarations (3345 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `continuous` holds 188 declarations (3345 lines) and was not read in full. 9 of 188 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/loft/loftSeamSpline/readLoftSeamCurvatures.ts:32), `1e-6` (src/internal/loft/engineLoftContract/SPLINE_GAP_SHARE.ts:2), `4` (src/internal/station-hermite/unflattenSectionFrame.ts:9), `5` (src/internal/station-hermite/unflattenSectionFrame.ts:9) (121 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `continuous` (src/geometry/surface/AutoMovieGeometrySeamStation.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/surface/AutoMovieGeometrySeamStation.ts:100 and name it here.

- satisfied: false

# src/geometry/surface/AutoMovieGeometrySeamStation.ts#AutoMovieGeometrySeamStation.copy

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `copy` holds 5 declarations (80 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/surface/AutoMovieGeometrySeamStation.ts:78 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `copy` holds 5 declarations (80 lines) and was not read in full. 0 of 5 declarations carry a citation-like comment. No numeral above 3 was found. The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `copy` (src/geometry/surface/AutoMovieGeometrySeamStation.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/surface/AutoMovieGeometrySeamStation.ts:78 and name it here.

- satisfied: false

# src/geometry/surface/AutoMovieGeometrySeamStation.ts#AutoMovieGeometrySeamStation.curvatures

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `curvatures` holds 2 declarations (62 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/surface/AutoMovieGeometrySeamStation.ts:41 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `curvatures` holds 2 declarations (62 lines) and was not read in full. 0 of 2 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/loft/loftSeamSpline/readLoftSeamCurvatures.ts:32). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `curvatures` (src/geometry/surface/AutoMovieGeometrySeamStation.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/surface/AutoMovieGeometrySeamStation.ts:41 and name it here.

- satisfied: false

# src/geometry/surface/AutoMovieGeometrySeamStation.ts#AutoMovieGeometrySeamStation.slopes

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `slopes` holds 4 declarations (116 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/surface/AutoMovieGeometrySeamStation.ts:57 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `slopes` holds 4 declarations (116 lines) and was not read in full. 0 of 4 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/loft/loftSeamSpline/readLoftSeamSlopes.ts:25). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `slopes` (src/geometry/surface/AutoMovieGeometrySeamStation.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/surface/AutoMovieGeometrySeamStation.ts:57 and name it here.

- satisfied: false
