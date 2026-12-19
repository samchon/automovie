# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.hammerfist

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the rear hammerfist downward blow through the punch template with its row preset; the compiler solves the descending arm path and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.hammerfist.params hammerfist rear preset over the authored params and calls playPunch, without computing the descent.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.hammerfist: Composes the rear hammerfist downward blow through the punch template with its row preset; the compiler solves the descending arm path and recovery. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.lexicon.test.ts` ("strike row %s prepares its named blow and reports the hit events", row `hammerfist`) exercises `AutoMovieMotionHumanStrike.hammerfist` directly and asserts that strike row hammerfist prepares its named blow and reports the hit events.
