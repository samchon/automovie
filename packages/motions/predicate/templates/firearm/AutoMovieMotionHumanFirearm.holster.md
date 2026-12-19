# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.holster

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes returning the firearm in hand to its authored holster target through the handling template's put-down; the compiler solves the placement and release.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Forwards the authored context unchanged to AutoMovieMotionHumanHandling.putDown, constructing no holster target or motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFirearm.holster: Composes returning the firearm in hand to its authored holster target through the handling template's put-down; the compiler solves the placement and release. The public SDK test `packages/motions/src/templates/firearm/AutoMovieMotionHumanFirearm.test.ts` ("firearm holster prepares the put-down to the hips") exercises `AutoMovieMotionHumanFirearm.holster` directly and asserts that firearm holster prepares the put-down to the hips.
