# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.holster

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes returning the firearm in hand to its authored holster target through the handling template's put-down; the compiler solves the placement and release.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Forwards the authored context unchanged to AutoMovieMotionHumanHandling.putDown, constructing no holster target or motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFirearm.holster: Composes returning the firearm in hand to its authored holster target through the handling template's put-down; the compiler solves the placement and release. It promises the firearm in hand put in its holster and let go. The feature case `firearm-holster` in `packages/motions/src/executable/cases/feature/firearmFeatures.ts` holsters a pistol held by its grip onto the `hips` bone beside the right hip, and requires the right hand gripping it at the film start and not at the film end.
