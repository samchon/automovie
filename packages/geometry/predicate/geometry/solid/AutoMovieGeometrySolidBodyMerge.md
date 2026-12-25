# src/geometry/solid/AutoMovieGeometrySolidBodyMerge.ts#AutoMovieGeometrySolidBodyMerge.atlas

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `atlas` holds 72 declarations (1593 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidBodyMerge.ts:21 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `atlas` holds 72 declarations (1593 lines) and was not read in full. 13 of 72 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/solid-cycle/prepareSolidCycleChart.ts:32), `4` (src/internal/solid-cycle/prepareSolidCycleChart.ts:45), `5` (src/internal/solid-cycle/prepareSolidCycleChart.ts:46), `0xffffffff` (src/internal/solid-cycle/solidCyclePhaseIndex.ts:16) (24 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `atlas` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/solid-cycle/solidCyclePrepare.test.ts, src/internal/solid-rail/solidRailSolveAtlas.test.ts). Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidBodyMerge.ts:21 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidBodyMerge.ts#AutoMovieGeometrySolidBodyMerge.kept

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `kept` holds 53 declarations (1090 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidBodyMerge.ts:55 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `kept` holds 53 declarations (1090 lines) and was not read in full. 13 of 53 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-9` (src/internal/solid-cycle/solidCycleReadPolyline.ts:21), `6` (src/internal/solid-cycle/solidCycleWindingCrossings.ts:23), `4` (src/internal/solid-cycle/solidCycleWindingCrossings.ts:34), `5` (src/internal/solid-cycle/solidCycleWindingCrossings.ts:34) (23 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `kept` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/solid-body/solidBodyMergeKept.test.ts). Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidBodyMerge.ts:55 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidBodyMerge.ts#AutoMovieGeometrySolidBodyMerge.merge

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `merge` holds 1017 declarations (28031 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `merge` holds 1017 declarations (28031 lines) and was not read in full. 40 of 1017 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/solid-body/solidBodyMergeMerge.ts:102), `8` (src/internal/solid-join/solidBlendChainOf.ts:15), `4` (src/internal/solid-join/solidBlendChainOf.ts:15), `1e-3` (src/internal/solid-join/solidBlendChainOf.ts:63) (331 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `merge` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidBodyMerge.ts:37 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
