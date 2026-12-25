# src/geometry/curve/AutoMovieGeometryPchipField64.ts#AutoMovieGeometryPchipField64.prototype.at

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`at`, `readPchipFieldAt`, `evaluatePchipPowers`, `overflowsBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `at` (src/geometry/curve/AutoMovieGeometryPchipField64.ts:53) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`at`, `readPchipFieldAt`, `evaluatePchipPowers`, `overflowsBinary64`) was read in full. Method: evaluation of the stored cubics; outside the support the end cubic extends, as stated. Its numerals above 3 are those of that definition: `6` (src/internal/curve-interpolation/evaluatePchipPowers.ts:13).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `at` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/curve-interpolation/readPchipFieldAt.test.ts). Repair: add a test of src/geometry/curve/AutoMovieGeometryPchipField64.ts:53 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false
