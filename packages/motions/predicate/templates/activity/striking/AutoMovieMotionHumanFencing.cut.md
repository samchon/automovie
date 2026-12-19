# src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.cut

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the cut phases, blade strike operand and optional support grip in the chosen cut line; the compiler solves the blade path and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Defaults the authored from field to above and delegates to playBladeAttack, which writes literal line directions, swing timing and strike target descriptors without cutting motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFencing.cut: Composes the cut phases, blade strike operand and optional support grip in the chosen cut line; the compiler solves the blade path and contact. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.remaining.test.ts` ("fencing cut refuses an unheld blade before cutting at the target") exercises `AutoMovieMotionHumanFencing.cut` directly and asserts that fencing cut refuses an unheld blade before cutting at the target.
