# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.cut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a downward cut from above with blade strike, optional support grip and recovery phases; the compiler solves the blade path and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Defaults from to above and delegates to playBladeAttack, which writes literal line directions, swing timing and strike target descriptors without computing the cut path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.cut: Composes a downward cut from above with blade strike, optional support grip and recovery phases; the compiler solves the blade path and contact. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.blade.test.ts` ("strike blade row %s prepares its authored stroke", row `cut`) exercises `AutoMovieMotionHumanStrike.cut` directly and asserts that strike blade row cut prepares its authored stroke.
