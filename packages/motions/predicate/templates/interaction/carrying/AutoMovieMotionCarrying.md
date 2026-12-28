# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.slideOnSurface

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`slideOnSurface` returns one act that slides the load along the authored way while the grips hold it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Surface, way, duration and stance are inputs; turning the load's site to face the surface is fixed assembly of the authored site.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionCarrying.test.ts` plays `slideOnSurface` with two holders and with `load`, `friction`, stated `stance`, and empty `grips` through the SDK. `AutoMovieMotionCarrying.manner.test.ts` plays `slideOnSurface` under a manner with drawn seeds and skill table values while keeping the outside body unchanged and required surface contact and grip met. `load` and `friction` of the surface are passed, but the only assertion is the place at the end of the authored way, which does not depend on them, so their effect is not observed.

- satisfied: false

# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.turn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`turn` returns one act of the turn on the bearing ends with the grips held to its end.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Facing, pivots, time and grips are inputs and the function computes nothing from them.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionCarrying.test.ts` plays `turn` observing mid-turn motion, target facing, single holder, empty `grips`, and a second holder through the SDK. `AutoMovieMotionCarrying.manner.test.ts` plays `turn` under a manner with drawn seeds and skill table values while keeping the outside body unchanged and required facing and load grip met. No case states `approach`, so this inherited input of the turn has no observed effect.

- satisfied: false

# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.carry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`carry` returns one act of the steps with the grips, the kept frame and the arrival.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Steps, grips, `keeps` and `arrival` are the author's; `null` omits the statement and supplies no other value.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionCarrying.test.ts` plays `carry` with `arrival: null` and stated `arrival`, `keeps` and `keeps: null`, and one or several holders through the SDK (verified passing locally on HEAD including `"carry covers stated arrival, keeps: null, and several holders"`). `AutoMovieMotionCarrying.manner.test.ts` plays `carry` under a manner with drawn seeds and skill table values while keeping the outside body unchanged and required load grip and kept attitude met. Every `carry` case states `stance: UNSTATED`, so the effect of `stance` is unobserved.

- satisfied: false

# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.carryHang

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`carryHang` returns one act of standing or walking with each load's grip, place and limb.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every grip, place, limb and movement is an input; a `null` omits its statement.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionCarrying.test.ts` plays `carryHang` with both `moves` variants, places, limbs, and `grip: null` (externally held load) through the SDK. `AutoMovieMotionCarrying.manner.test.ts` plays `carryHang` under a manner with drawn seeds and skill table values while keeping the outside body unchanged and required load placement and grip met. No `carryHang` case states a `stance`, so its effect is unobserved.

- satisfied: false
