# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.holster

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes returning the firearm in hand to its authored holster target through the handling template's put-down; the compiler solves the placement and release.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Forwards the authored context unchanged to AutoMovieMotionHumanHandling.putDown, constructing no holster target or motion.
