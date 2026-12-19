# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.lunge

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a thrust with a leading-foot lunge and recovery through the blade attack declaration; the compiler solves the arm, step and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Adds the literal advance lunge override to the authored params and delegates to playBladeAttack, computing no lunge travel.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.lunge: Composes a thrust with a leading-foot lunge and recovery through the blade attack declaration; the compiler solves the arm, step and contact. The feature case `weapon-strike-lunge` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` lunges with a sword taken in the right hand at a point 1.8 m ahead at chest height, past the standing arm and blade, and requires the sword's point on that point at `stroke` with the hand still gripping it.
