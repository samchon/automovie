# src/space/AutoMovieGeometrySurfaceLayer.ts#AutoMovieGeometrySurfaceLayer.IPrepared.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`read` (src/space/AutoMovieGeometrySurfaceLayer.ts:85) declares a signature only. Its name and parameters carry no action, body, body part or kind of object, and it has no constant or branch.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven at the declaration. `read` (src/space/AutoMovieGeometrySurfaceLayer.ts:85) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. Repair: cite the implementers' statements, or take type declarations out of the claim.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven at the declaration. `read` (src/space/AutoMovieGeometrySurfaceLayer.ts:85) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. No test is attributed to the signature. Repair: cite the implementers' tests, or take type declarations out of the claim.

- satisfied: false

# src/space/AutoMovieGeometrySurfaceLayer.ts#AutoMovieGeometrySurfaceLayer.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `prepare` holds 487 declarations (14380 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/space/AutoMovieGeometrySurfaceLayer.ts:100 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepare` holds 487 declarations (14380 lines) and was not read in full. 59 of 487 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `90` (src/internal/surface-marks/prepareSurfaceLayer.ts:33), `180` (src/internal/rotation/quaternion/DEG2RAD.ts:2), `4` (src/internal/surface-marks/prepareSurfaceLayer.ts:281), `6` (src/internal/mesh-nearest/prepareNearestSurfacePoint.ts:33) (281 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `prepare` (src/space/AutoMovieGeometrySurfaceLayer.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/space/AutoMovieGeometrySurfaceLayer.ts:100 and name it here.

- satisfied: false
