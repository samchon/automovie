# src/math/algebra/AutoMovieGeometrySingleRounding.ts#AutoMovieGeometrySingleRounding.reach

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`reach`, `singleRoundingReach`, `SHARE`, `ROUNDINGS`, `ROUNDING`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `reach` (src/math/algebra/AutoMovieGeometrySingleRounding.ts:20) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`reach`, `singleRoundingReach`, `SHARE`, `ROUNDINGS`, `ROUNDING`) was read in full. Method: n successive roundings in the share n u, cited to Higham; u = 2^-24 is single precision's, and 64 roundings is stated as chosen. Its numerals above 3 are those of that definition: `64` (src/internal/single-rounding/singleRoundingReach.ts:20), `16_777_216` (src/internal/single-rounding/singleRoundingReach.ts:23).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 2 test file(s) name `reach` (packages/physics/src/internal/inspection/measureScene.test.ts, packages/render/src/internal/collision-inspection/prepareLazyCollisionSurface.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/math/algebra/AutoMovieGeometrySingleRounding.ts:20 and name it here.

- satisfied: false
