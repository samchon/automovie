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

Verified through the public namespace in src/space/AutoMovieGeometryVesselContents.test.ts on unrelated box and inverted square pyramid solids, inverted triangle windings, arbitrary tilt angles, repose angles, and clamped 0/1 bounds.

- satisfied: true

# src/space/AutoMovieGeometryVesselContents.ts#AutoMovieGeometryVesselContents.stream

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure (`stream`, `throwStream`, `PLACES`, `SLOW`) was read in full. The call path reaches `stream` (src/space/AutoMovieGeometryVesselContents.ts:107), which knows vessels and the liquid in them. 3 more declarations on the path carry such knowledge, among them `throwStream`, `PLACES`, `SLOW`. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`stream`, `throwStream`, `DEFAULT_RELATIVE_SAGITTA`, `MAX_SEGMENTS`, `DEFAULT_MIN_SPEED`) was read in full. Method: ballistic free-fall kinematics combined with steady incompressible continuity `pi * r^2 * |v| = flow` cited to Batchelor 1967 §2.1 in src/internal/vessel-contents/throwStream.ts:25-70. Sample count is derived from the exact parabolic chord sagitta (`falls / 1024` default or caller `chordError`, capped at `MAX_SEGMENTS = 1024`), minimum speed is derived from caller `maxRadius` (`DEFAULT_MIN_SPEED = 0.1` m/s fallback), and non-positive `flow`/`falls` or zero gravity returns `[]`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/space/AutoMovieGeometryVesselContents.test.ts across horizontal and vertical drops, custom `chordError` sagitta scaling, `maxRadius` stagnation capping, and empty returns on zero flow, zero gravity, or non-positive falls.

- satisfied: true
