# src/templates/interaction/touch/AutoMovieMotionTouch.ts#AutoMovieMotionTouch.touch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Contact.rest` lays an end on its place, `Posture.layOver` strokes there, `Contact.slide` draws an end over it, `Reach.repeat` taps, and `Reach.bring` leads an end beside its place and back. `Posture.show` states how its members stand.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The ends, their places, strokes, ways, passes and shapes, the seconds and the stance are parameters. Whether an end touches or misses is the author's choice.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

One end strokes the place that it lies on, one taps twice and one stays beside its place with a shown posture, and the act ends when the last one is back. In a second test a held box is drawn over a surface, touches it all the way, and its grip lasts on. The stance and a way that turns at one place are not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/templates/interaction/touch/AutoMovieMotionTouch.ts#AutoMovieMotionTouch.highFive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Contact.rest` joins each pair of ends, and `Reach.bring` leads them to the place where they meet and back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The pairs, the places, the seconds and the stance are parameters. The speed of a pair stands in its own join.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Two arms meet at the stated place, stay together for their time, and one goes back. A stated speed, further pairs and the stance are not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/templates/interaction/touch/AutoMovieMotionTouch.ts#AutoMovieMotionTouch.blownKiss

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Contact.rest` touches the place, `Reach.bring` sends the end on and back, and `Posture.show` opens its members on the way.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The touch, both places, the open values, the seconds and the stance are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

An end touches its place, is sent on while a member opens, stays there and comes back. The stance is not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false
