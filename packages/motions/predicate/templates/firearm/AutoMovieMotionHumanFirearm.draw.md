# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.draw

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Delegates to `AutoMovieMotionHumanHandling.pickUp` targeting the pistol's `grip` handle with the documented 0.15 m vertical clearance lift and names the resulting play `"draw"`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Forwards only the authored `prop` and `hand` fields with the explicit `"grip"` handle and 0.15 m lift into the pickup declaration; the compiler computes reach timing, grasp closure and lift trajectory.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime case `draw takes the pistol grip and lifts it 15 cm clear` in `packages/motions/src/templates/firearm/AutoMovieMotionHumanFirearm.test.ts` compiles `AutoMovieMotionHumanFirearm.draw` through `AutoMovieCompiler` and verifies the right-hand grip at film end plus at least 0.15 m vertical lift of `gun.grip`.
