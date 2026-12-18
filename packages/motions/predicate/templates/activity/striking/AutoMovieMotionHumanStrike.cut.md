# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.cut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a downward cut from above with blade strike, optional support grip and recovery phases; the compiler solves the blade path and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Defaults from to above and delegates to playBladeAttack, which writes literal line directions, swing timing and strike target descriptors without computing the cut path.
