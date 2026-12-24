# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.steps

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One cycle with a relation for each contact of each end, an optional base for its limb, an optional path for what is carried and a wish for balance. The compiler unrolls the passes and finds each pose.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Ends, phases, shares, places, step, period, number of passes and limb values are parameters. No gait has a name or a table here.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two, four and six ends stand at their places at the stated shares while the body goes evenly, and one end keeps a place from late in a pass into the next one. A free period, a limb with a base and a passage that its mass alone carries are not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.jump

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Relations that end and others that begin after a gap, with wishes for the lowest pose and for the pose in the air. In the gap weight alone leads the body.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Places, seconds, depth, pose and turns are parameters. The height is no parameter, because it follows from the seconds.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Four legs leave the ground and land elsewhere, and the body flies on the parabola of the stated time. Turns in the air are not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.turn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A goal on the facing of a frame, and the relations of the ends that bear it with the turn about their normal open.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Facing, seconds, spread, ends and what stays at each end are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A body on four legs turns to its facing while its feet stay in place. A facing that the legs cannot reach is not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.ride

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The relations between a body and what carries it, and the path of the carrier.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Seats, path, pace, seconds and pose are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A block goes along with a cart on a straight way. A body with joints on an animal is not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false
