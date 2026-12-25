# src/geometry/loft/AutoMovieGeometryLoftViewFullSource.ts#AutoMovieGeometryLoftViewFullSource.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `create` holds 413 declarations (9944 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `create` holds 413 declarations (9944 lines) and was not read in full. 21 of 413 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `8` (src/internal/loft/engineLoftViewFullSource/create.ts:242), `4` (src/internal/loft/engineLoftReliefCompose/prepareReliefJetStation.ts:105), `5` (src/internal/loft/engineLoftReliefCompose/prepareReliefJetStation.ts:106), `6` (src/internal/view-loft-inputs/loftWorldJet.ts:38) (286 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `create` (src/geometry/loft/AutoMovieGeometryLoftJet.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/loft/AutoMovieGeometryLoftViewFullSource.ts:16 and name it here.

- satisfied: false
