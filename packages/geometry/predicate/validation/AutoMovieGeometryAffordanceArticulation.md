# src/validation/AutoMovieGeometryAffordanceArticulation.ts#AutoMovieGeometryAffordanceArticulation.kinds

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`kinds`, `ARTICULATION_KINDS`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `kinds` (src/validation/AutoMovieGeometryAffordanceArticulation.ts:22) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`kinds`, `ARTICULATION_KINDS`) was read in full. Method: a lookup of the one part that the declaration names; ambiguity gives `undefined`. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `kinds` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/validation/AutoMovieGeometryAffordanceArticulation.ts:22 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/validation/AutoMovieGeometryAffordanceArticulation.ts#AutoMovieGeometryAffordanceArticulation.surfaceCarrier

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`surfaceCarrier`, `surfaceCarrier`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `surfaceCarrier` (src/validation/AutoMovieGeometryAffordanceArticulation.ts:39) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`surfaceCarrier`, `surfaceCarrier`) was read in full. Method: a lookup of the one part that the declaration names; ambiguity gives `undefined`. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `surfaceCarrier` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/affordance-admission/surfaceCarrier.test.ts). Repair: add a test of src/validation/AutoMovieGeometryAffordanceArticulation.ts:39 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
