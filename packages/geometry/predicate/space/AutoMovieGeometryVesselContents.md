# src/space/AutoMovieGeometryVesselContents.ts#AutoMovieGeometryVesselContents.IPrepared.cut

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. This signature (src/space/AutoMovieGeometryVesselContents.ts:57) belongs to a contract that knows vessels and the liquid in them. Repair: rewrite the contract over supplied shapes and laws only.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven at the declaration. `cut` (src/space/AutoMovieGeometryVesselContents.ts:57) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. Repair: cite the implementers' statements, or take type declarations out of the claim.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven at the declaration. `cut` (src/space/AutoMovieGeometryVesselContents.ts:57) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. No test is attributed to the signature. Repair: cite the implementers' tests, or take type declarations out of the claim.

- satisfied: false

# src/space/AutoMovieGeometryVesselContents.ts#AutoMovieGeometryVesselContents.IPrepared.holds

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. This signature (src/space/AutoMovieGeometryVesselContents.ts:60) belongs to a contract that knows vessels and the liquid in them. Repair: rewrite the contract over supplied shapes and laws only.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven at the declaration. `holds` (src/space/AutoMovieGeometryVesselContents.ts:60) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. Repair: cite the implementers' statements, or take type declarations out of the claim.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven at the declaration. `holds` (src/space/AutoMovieGeometryVesselContents.ts:60) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. No test is attributed to the signature. Repair: cite the implementers' tests, or take type declarations out of the claim.

- satisfied: false

# src/space/AutoMovieGeometryVesselContents.ts#AutoMovieGeometryVesselContents.IPrepared.surface

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. This signature (src/space/AutoMovieGeometryVesselContents.ts:54) belongs to a contract that knows vessels and the liquid in them. Repair: rewrite the contract over supplied shapes and laws only.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven at the declaration. `surface` (src/space/AutoMovieGeometryVesselContents.ts:54) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. Repair: cite the implementers' statements, or take type declarations out of the claim.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven at the declaration. `surface` (src/space/AutoMovieGeometryVesselContents.ts:54) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. No test is attributed to the signature. Repair: cite the implementers' tests, or take type declarations out of the claim.

- satisfied: false

# src/space/AutoMovieGeometryVesselContents.ts#AutoMovieGeometryVesselContents.IPrepared.tilts

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. This signature (src/space/AutoMovieGeometryVesselContents.ts:69) belongs to a contract that knows vessels and the liquid in them. Repair: rewrite the contract over supplied shapes and laws only.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven at the declaration. `tilts` (src/space/AutoMovieGeometryVesselContents.ts:69) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. Repair: cite the implementers' statements, or take type declarations out of the claim.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven at the declaration. `tilts` (src/space/AutoMovieGeometryVesselContents.ts:69) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. No test is attributed to the signature. Repair: cite the implementers' tests, or take type declarations out of the claim.

- satisfied: false

# src/space/AutoMovieGeometryVesselContents.ts#AutoMovieGeometryVesselContents.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `prepare` holds 71 declarations (1408 lines) and was not read in full. The call path reaches `prepare` (src/space/AutoMovieGeometryVesselContents.ts:76), which knows vessels and the liquid in them. 11 more declarations on the path carry such knowledge, among them `fillVessel`, `measureBelow`, `UP`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepare` holds 71 declarations (1408 lines) and was not read in full. 12 of 71 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `9` (src/internal/vessel-contents/fillVessel.ts:28), `6` (src/internal/vessel-contents/fillVessel.ts:46), `4` (src/internal/vessel-contents/fillVessel.ts:47), `7` (src/internal/vessel-contents/fillVessel.ts:47) (142 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `prepare` (src/space/AutoMovieGeometryVesselContents.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/space/AutoMovieGeometryVesselContents.ts:76 and name it here.

- satisfied: false

# src/space/AutoMovieGeometryVesselContents.ts#AutoMovieGeometryVesselContents.stream

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure (`stream`, `throwStream`, `PLACES`, `SLOW`) was read in full. The call path reaches `stream` (src/space/AutoMovieGeometryVesselContents.ts:107), which knows vessels and the liquid in them. 3 more declarations on the path carry such knowledge, among them `throwStream`, `PLACES`, `SLOW`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Broken. The call closure (`stream`, `throwStream`, `PLACES`, `SLOW`) was read in full. `PLACES = 17` and `SLOW = 0.1` m/s (src/internal/vessel-contents/throwStream.ts:6 and :9) are chosen by eye with no size they hold for, and no work is cited for the thrown stream. Repair: derive the samples from the drawn curve's error and the least speed from the caller's radius limit, and cite the stream law.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `stream` (src/space/AutoMovieGeometryVesselContents.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/space/AutoMovieGeometryVesselContents.ts:107 and name it here.

- satisfied: false
