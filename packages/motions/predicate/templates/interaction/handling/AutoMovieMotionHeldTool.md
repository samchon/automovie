# src/templates/interaction/handling/AutoMovieMotionHeldTool.ts#AutoMovieMotionHeldTool.write

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Contact.slide` keeps the tip on the surface and leads it through the points at their moments, and `Reach.bring` lifts it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Points, seconds, corners, the attitude of the tool and the stance are parameters. Between two points the compiler finds the way.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The tip passes three points at their seconds, stays on the surface between them and is lifted. The attitude of a tool is not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHeldTool.ts#AutoMovieMotionHeldTool.workHeld

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Reach.bring` leads the tool to its place, and `Contact.drive` moves its joint with the member to the worked value, keeps it there and lets it come back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The place, the member, the joint, both values, the pace, the stance and the seconds are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

A tool on a rail comes to its place and stays there, its joint has the stated values, and the member stays on it. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false
