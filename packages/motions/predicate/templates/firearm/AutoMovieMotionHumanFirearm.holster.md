# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.holster

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Delegates directly to `AutoMovieMotionHumanHandling.putDown` to seat the held handgun onto its authored bone, socket or world holster destination and release the shooting grip under the play name `"holster"`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the authored `IPutDown` declaration unchanged into `AutoMovieMotionHumanHandling.putDown` without inspecting bone frames, computing holster offsets or timing finger opening.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The runtime case `holster seats the pistol on the hip and releases the grip` in `packages/motions/src/templates/firearm/AutoMovieMotionHumanFirearm.test.ts` compiles `AutoMovieMotionHumanFirearm.holster` through `AutoMovieCompiler` and checks released right-hand grip and hip custody on `gun`.
