# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.slideOnSurface

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`slideOnSurface` returns one act that slides the load along the authored way while the grips hold it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Surface, way, duration and stance are inputs; turning the load's site to face the surface is fixed assembly of the authored site.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionCarrying.test.ts:42-62` plays an eased two-holder slide; `load`, `friction`, a stated `stance` and empty `grips` are not observed. Required: play them. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.turn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`turn` returns one act of the turn on the bearing ends with the grips held to its end.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Facing, pivots, time and grips are inputs and the function computes nothing from them.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionCarrying.test.ts:100-114` plays one turn with one grip and checks the facing and the distance at the end only; the way between, empty `grips` and a second holder are not observed. Required: check the motion in between and the other options. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.carry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`carry` returns one act of the steps with the grips, the kept frame and the arrival.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Steps, grips, `keeps` and `arrival` are the author's; `null` omits the statement and supplies no other value.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionCarrying.test.ts:116-138` passes `arrival: null` only and one holder, so a stated arrival, `keeps: null` and several holders are not observed. Required: play them. The suite was not run in this review.

- satisfied: false

# src/templates/interaction/carrying/AutoMovieMotionCarrying.ts#AutoMovieMotionCarrying.carryHang

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`carryHang` returns one act of standing or walking with each load's grip, place and limb.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every grip, place, limb and movement is an input; a `null` omits its statement.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionCarrying.test.ts:116-166` plays both variants of `moves` and places and limbs, but never `grip: null`. Required: play a load that a statement of the author holds. The suite was not run in this review.

- satisfied: false
