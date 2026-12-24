# src/templates/interaction/grappling/AutoMovieMotionGrappling.ts#AutoMovieMotionGrappling.clinch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Contact.hold` keeps each hold, `Closing.close` closes the members behind it, and `Reach.bring` leads the ends back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The holds, their members, the seconds, the ways back and the stance are parameters. Who gives way is stated by each hold or follows from the bodies.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

One arm takes hold of another one that stays where it is, lets go after its time and comes back. Members and the stance are not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/templates/interaction/grappling/AutoMovieMotionGrappling.ts#AutoMovieMotionGrappling.grapple

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It takes hold as `clinch` does. `Reach.bring` draws the frames of the bodies to their places.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The holds, the outcome, the places, the seconds and the stance are parameters. The author decides whether anybody moves.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

One arm draws the other one to a place and keeps it there, and in a second case nobody moves. Members, the stance and what bears a body that is thrown are not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false
