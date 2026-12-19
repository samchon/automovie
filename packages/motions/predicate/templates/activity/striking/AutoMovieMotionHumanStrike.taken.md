# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.taken

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes keeping a stopped blade on the parry that took it until the freeing action ends; the compiler solves the arm and carried blade contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playBladeTaken, which writes literal between-site targets and effector shares from the parry params and until clock, without computing blade position.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.taken: Composes keeping a stopped blade on the parry that took it until the freeing action ends; the compiler solves the arm and carried blade contact. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.remaining.test.ts` ("strike taken refuses an unknown parry anchor") exercises `AutoMovieMotionHumanStrike.taken` directly and asserts that strike taken refuses an unknown parry anchor.
