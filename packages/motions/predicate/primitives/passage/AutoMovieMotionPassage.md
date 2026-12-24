# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.steps

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One cycle with a relation for each contact of each end, an optional base for its limb, an optional path for what is carried and a wish for balance. The compiler unrolls the passes and finds each pose.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Ends, phases, shares, places, step, period, number of passes, limb values and their ramp are parameters. No gait has a name or a table here.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two, four and six ends stand at their places at the stated shares while the body goes evenly, and one end keeps a place from late in a pass into the next one. An end that hangs waits until the act begins, and in the second pass sets out where it let go. A limb with a base comes to its values over its ramp and has them in every pass. A free period and a passage that its mass alone carries are not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.repeat

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One cycle with a member for each part: wishes for the frames and joints of each position, a relation for each contact and a base for the joints between them. An instant names each position of each pass. The compiler unrolls the passes and finds each pose.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Parts, phases, shares, frames, values, contacts, period and number of passes are parameters. A position sets out where the one before it is left.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

One part touches its place in both passes, and another one with a later phase takes and keeps its low position, comes back to the high one and turns a joint between them, at the named moments. A symmetry is not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.jump

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Relations that end and others that begin after a gap, with wishes for the lowest pose and for the pose in the air. In the gap weight alone leads the body.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Places, seconds, depth, both poses, the share of the flight at which the second one counts and the turns are parameters. The height is no parameter, because it follows from the seconds.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Four legs leave the ground and land elsewhere, and the body flies on the parabola of the stated time. A body that waits for the act stands still until then. Turns in the air are not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.course

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A moment for each beat, a relation for each contact between two of them, wishes and bases for the pose at each beat, and a wish for balance where the author asks for it. Where no relation bears the body, weight alone leads it.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Beats, seconds, contacts, poses, turns and balance are parameters. No figure has a name or a table here, and nothing chooses which end bears the body next.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A body crouches, flies, lands, crouches and flies again. Its beats come at their seconds, its feet stand at the places of each contact, and it flies on the parabola of the stated time in both gaps. Turns, a base of joints and ends that take turns in bearing are not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.turn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A goal on the facing of a frame, the relations of the ends that bear it with the turn about their normal open, and a wish for balance.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Facing, seconds, spread, ends, balanced bodies and what stays at each end are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A body on four legs turns to its facing while its feet stay in place. A facing that the legs cannot reach is not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.ride

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The relations between a body and what carries it, the path of the carrier and a wish for balance.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Seats, path, pace, seconds, balanced bodies and pose are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A block goes along with a cart on a straight way. A body with joints on an animal is not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false
