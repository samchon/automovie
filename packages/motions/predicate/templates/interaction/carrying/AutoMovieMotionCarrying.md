# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.slideOnSurface

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`slideOnSurface` returns one act that slides the load along the authored way while the grips hold it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Surface, way, duration and stance are inputs; turning the load's site to face the surface is fixed assembly of the authored site.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionCarrying.test.ts` plays `slideOnSurface` with two holders and with `load`, `friction`, stated `stance`, and empty `grips` through the SDK. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.turn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`turn` returns one act of the turn on the bearing ends with the grips held to its end.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Facing, pivots, time and grips are inputs and the function computes nothing from them.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionCarrying.test.ts` plays `turn` observing mid-turn motion, target facing, single holder, empty `grips`, and a second holder through the SDK. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.carry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`carry` returns one act of the steps with the grips, the kept frame and the arrival.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Steps, grips, `keeps` and `arrival` are the author's; `null` omits the statement and supplies no other value.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionCarrying.test.ts` plays `carry` with `arrival: null` and stated `arrival`, `keeps` and `keeps: null`, and one or several holders through the SDK. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.carryHang

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`carryHang` returns one act of standing or walking with each load's grip, place and limb.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every grip, place, limb and movement is an input; a `null` omits its statement.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionCarrying.test.ts` plays `carryHang` with both `moves` variants, places, limbs, and `grip: null` (externally held load) through the SDK. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true
