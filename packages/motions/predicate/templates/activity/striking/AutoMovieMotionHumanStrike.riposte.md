# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.riposte

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a thrust out of a parry with blade strike and support grip phases; the compiler solves the returning point path and target contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Forwards the authored context unchanged to playBladeAttack, constructing no riposte trajectory.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.riposte: Composes a thrust out of a parry with blade strike and support grip phases; the compiler solves the returning point path and target contact. The feature case `weapon-strike-riposte` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` thrusts with a sword taken in the right hand at a point 1 m ahead at chest height and requires the sword's point on that point at `stroke` with the hand still gripping it.
