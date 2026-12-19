# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.parry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes meeting an incoming blade with the forte or closing a line, with optional carried blade follow and support grip; the compiler solves the parry and blade contacts.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playBladeParry, which writes literal forte and foible shares, meeting between-blade or drill targets and facing vectors from the opening, without solving blade motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.parry: Composes meeting an incoming blade with the forte or closing a line, with optional carried blade follow and support grip; the compiler solves the parry and blade contacts. The feature case `weapon-strike-parry` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` closes the high outside line as a drill with a sword taken in the right hand and requires `strokeStart` before `stroke` and the hand still gripping the sword at `stroke`.
