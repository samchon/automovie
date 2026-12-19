# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.cut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a downward cut from above with blade strike, optional support grip and recovery phases; the compiler solves the blade path and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Defaults from to above and delegates to playBladeAttack, which writes literal line directions, swing timing and strike target descriptors without computing the cut path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.cut: Composes a downward cut from above with blade strike, optional support grip and recovery phases; the compiler solves the blade path and contact. The feature case `weapon-strike-cut` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` cuts with a sword taken in the right hand at a point 1 m ahead at chest height, and requires `strokeStart`, `stroke` and `strokeEnd` in that order, the sword's edge on that point at `stroke` and lower there than at `strokeStart`, and the hand still gripping the sword at `stroke`.
