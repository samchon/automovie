# src/templates/interaction/handling/AutoMovieMotionToolUse.ts#AutoMovieMotionToolUse.useTool

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Reach.bring` leads the tool to the work, `Reach.repeat` repeats the stroke, and `Reach.bring` leads it back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The places of the stroke, its touches, its period, its count and the bearings are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Two and four strokes pass the same places at the same shares, and the tool goes back behind the last one. A stroke that touches is tested at the primitive. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false
