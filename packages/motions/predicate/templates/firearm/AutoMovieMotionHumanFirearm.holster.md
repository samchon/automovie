# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.holster

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes returning the firearm in hand to its authored holster target through the handling template's put-down; the compiler solves the placement and release.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Forwards the authored context unchanged to AutoMovieMotionHumanHandling.putDown, constructing no holster target or motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanFirearm.holster` keeps its promise: Composes returning the firearm in hand to its authored holster target through the handling template's put-down; the compiler solves the placement and release. The firearm stance, draw and fire promises have no dedicated SDK case yet; the closest checked weapon work is in `src/executable/cases/feature/weaponFeatures.ts` (`weapon-thrust`, `weapon-drop`, `weapon-armed-travel`).
