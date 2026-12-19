# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.spinningElbow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the spinning rear elbow through the close-strike template with its row preset and pivot; the compiler solves the turn, elbow strike and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Spreads the literal STRIKE_ROWS.spinningElbow.params spinningElbow rear preset onto the authored params and forwards to playCloseStrike, deriving no spin path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.spinningElbow: Composes the spinning rear elbow through the close-strike template with its row preset and pivot; the compiler solves the turn, elbow strike and recovery. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.lexicon.test.ts` ("strike row %s prepares its named blow and reports the hit events", row `spinningElbow`) exercises `AutoMovieMotionHumanStrike.spinningElbow` directly and asserts that strike row spinningElbow prepares its named blow and reports the hit events.
