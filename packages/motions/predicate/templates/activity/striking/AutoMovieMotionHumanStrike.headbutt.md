# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.headbutt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the forehead headbutt through the close-strike template with its row preset and optional neck hold; the compiler solves the head drive and clinch.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.headbutt.params headbutt preset onto the authored params and forwards to playCloseStrike, computing no forehead path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.headbutt: Composes the forehead headbutt through the close-strike template with its row preset and optional neck hold; the compiler solves the head drive and clinch. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.lexicon.test.ts` ("strike row %s prepares its named blow and reports the hit events", row `headbutt`) exercises `AutoMovieMotionHumanStrike.headbutt` directly and asserts that strike row headbutt prepares its named blow and reports the hit events.
