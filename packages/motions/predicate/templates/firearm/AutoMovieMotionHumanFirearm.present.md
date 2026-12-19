# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.present

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes raise and presented phases with the shooting arm's reach to the sight line at the chosen carriage and a custody keep; the compiler solves the aim.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds literal raise 0.7 and default hold one phases, a look-along goal from FIREARM_POSES and the sight line, and a custody carry record without computing arm pose.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanFirearm.present` keeps its promise: Composes raise and presented phases with the shooting arm's reach to the sight line at the chosen carriage and a custody keep; the compiler solves the aim. The firearm stance, draw and fire promises have no dedicated SDK case yet; the closest checked weapon work is in `src/executable/cases/feature/weaponFeatures.ts` (`weapon-thrust`, `weapon-drop`, `weapon-armed-travel`).
