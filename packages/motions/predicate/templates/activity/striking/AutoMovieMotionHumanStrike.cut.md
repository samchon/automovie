# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.cut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a downward cut from above with blade strike, optional support grip and recovery phases; the compiler solves the blade path and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Defaults from to above and delegates to playBladeAttack, which writes literal line directions, swing timing and strike target descriptors without computing the cut path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.cut` keeps its promise: Composes a downward cut from above with blade strike, optional support grip and recovery phases; the compiler solves the blade path and contact. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
