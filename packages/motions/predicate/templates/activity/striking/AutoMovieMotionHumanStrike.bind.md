# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.bind

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a parry held on the attacker's blade for one second with arm and support grip declarations; the compiler solves the sustained blade contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Adds literal hold one to the authored parry params and forwards to playBladeParry, deriving no blade displacement.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.bind: Composes a parry held on the attacker's blade for one second with arm and support grip declarations; the compiler solves the sustained blade contact. The feature case `weapon-strike-bind` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` binds on the high outside line as a drill with a sword taken in the right hand and requires `strokeStart` before `stroke` and the hand still gripping the sword at `stroke`.
