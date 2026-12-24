# src/templates/activity/sport/AutoMovieMotionCourt.ts#AutoMovieMotionCourt.guard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Reach.bring` keeps the guard at the weighted middle of the stated frames, `Passage.steps` moves the feet, and `Reach.bring` and `Reach.look` raise and point what else is stated.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The frames and their weights, the seconds, the steps, the raised ends, the looks and the stance are parameters. Nothing here foresees where the opponent goes.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

An end comes between a falling block and a fixed one and follows their weighted middle until the act ends. Steps, raised ends and looks are not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false
