# src/physics/dynamics/AutoMovieGeometryGravity.ts#AutoMovieGeometryGravity.down

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`down`, `STANDARD_GRAVITY`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `down` (src/physics/dynamics/AutoMovieGeometryGravity.ts:19) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`down`, `STANDARD_GRAVITY`) was read in full. Method: standard gravity 9.80665 m/s2, cited to the 3rd CGPM and ISO 80000-3. Its numerals above 3 are those of that definition: `9.80665` (src/internal/physical-gravity/STANDARD_GRAVITY.ts:2).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/physics/dynamics/AutoMovieGeometryGravity.test.ts: `STANDARD` equals 9.80665 and `down()` returns detached `{ x: 0, y: -9.80665, z: 0 }` vectors unaffected by caller mutation; the function is total and has no no-value result.

- satisfied: true
