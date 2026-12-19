# src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.present

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes raise and presented phases with the shooting arm's reach to the sight line at the chosen carriage and a custody keep; the compiler solves the aim.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds literal raise 0.7 and default hold one phases, a look-along goal from FIREARM_POSES and the sight line, and a custody carry record without computing arm pose.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFirearm.present: Composes raise and presented phases with the shooting arm's reach to the sight line at the chosen carriage and a custody keep; the compiler solves the aim. The public SDK test `packages/motions/src/templates/firearm/AutoMovieMotionHumanFirearm.test.ts` ("firearm present brings the gun to the %s carriage", row `aim`) exercises `AutoMovieMotionHumanFirearm.present` directly and asserts that firearm present brings the gun to the aim carriage.
