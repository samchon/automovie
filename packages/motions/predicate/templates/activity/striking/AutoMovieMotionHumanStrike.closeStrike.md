# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.closeStrike

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes close-range elbow, turning-fist or forehead strikes with guard holds, optional spin and trunk turn; the compiler solves the strike and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playCloseStrike, which writes literal punch-range share phases, TURN table degrees, spinning pivot count and outcome rules by target kind and feint, without computing the strike path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.closeStrike: Composes close-range elbow, turning-fist or forehead strikes with guard holds, optional spin and trunk turn; the compiler solves the strike and contact. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.remaining.test.ts` ("strike closeStrike refuses a missing target person") exercises `AutoMovieMotionHumanStrike.closeStrike` directly and asserts that strike closeStrike refuses a missing target person.
