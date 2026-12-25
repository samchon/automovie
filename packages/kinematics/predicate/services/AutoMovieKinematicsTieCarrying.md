# src/services/AutoMovieKinematicsTieCarrying.ts#AutoMovieKinematicsTieCarrying.carry

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the ties of a rig, the values of its coordinates and the tolerance. The call path has 124 declarations in 49 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Carries tooth-and-slack tie state across coordinate changes via `carryBodyTies` (`frame-reading/carryBodyTies.ts`, `@reference` added in `2c5dbc15ba`) and `carryTies` (`packages/geometry/src/internal/tie-carry/carryTies.ts`, `@reference` added in `a89d772a9c`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsTieCarrying.test.ts` (1 case). Verifies `carry` and `missesOf` on a geared hinge + slide rig with one-way ratchet pitch across scales (`0.05`, `10`); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsTieCarrying.ts#AutoMovieKinematicsTieCarrying.valuesAt

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the ties of a rig, the values of its coordinates and the tolerance. The call path has 8 declarations in 8 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: evaluates the cubic of each coordinate at the second from the asked side, or takes its still value. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsTieCarrying.test.ts` (1 case). Verifies `valuesAt` reads coordinate curves and still fallbacks across scales (`0.05`, `10`); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsTieCarrying.ts#AutoMovieKinematicsTieCarrying.missesOf

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the ties of a rig, the values of its coordinates and the tolerance. The call path has 11 declarations in 8 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Angles take the fixed 0.001 rad allowance of coordinateAllowance.ts:10 instead of the declared angle tolerance. Repair: derive it from the declared tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsTieCarrying.test.ts` (1 case). Verifies `carry` and `missesOf` on a geared hinge + slide rig with one-way ratchet pitch across scales (`0.05`, `10`); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true
