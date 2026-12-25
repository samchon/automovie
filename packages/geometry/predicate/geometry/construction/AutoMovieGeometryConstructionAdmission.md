# src/geometry/construction/AutoMovieGeometryConstructionAdmission.ts#AutoMovieGeometryConstructionAdmission.admit

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `admit` holds 279 declarations (6668 lines) and was not read in full. `AutoMovieGeometryConstructionRelativeTolerance` now states its dimensionless relative admission fraction without subject-specific rationale, but the remaining call closure was not read in full. Repair: read the closure from src/geometry/construction/AutoMovieGeometryConstructionAdmission.ts:26 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `admit` holds 279 declarations (6668 lines) and was not read in full. 19 of 279 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `8` (src/internal/solid-construction/admitConstruction.ts:200), `4` (src/internal/solid-construction/admitConstruction.ts:201), `1000` (src/internal/construction-profile/createConstructionLoft.ts:79), `6` (src/internal/construction-profile/prepareLoftLoop.ts:160) (237 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `admit` (src/geometry/construction/AutoMovieGeometryConstruction.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/construction/AutoMovieGeometryConstructionAdmission.ts:26 and name it here.

- satisfied: false
