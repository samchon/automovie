# src/physics/dynamics/AutoMovieGeometryGravity.ts#AutoMovieGeometryGravity.down

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`down`, `STANDARD_GRAVITY`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `down` (src/physics/dynamics/AutoMovieGeometryGravity.ts:19) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`down`, `STANDARD_GRAVITY`) was read in full. Method: standard gravity 9.80665 m/s2, cited to the 3rd CGPM and ISO 80000-3. Its numerals above 3 are those of that definition: `9.80665` (src/internal/physical-gravity/STANDARD_GRAVITY.ts:2).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `down` (packages/physics/src/internal/support-region/prepareSupportRegion.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/physics/dynamics/AutoMovieGeometryGravity.ts:19 and name it here.

- satisfied: false
