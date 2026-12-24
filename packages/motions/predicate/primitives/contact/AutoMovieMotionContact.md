# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.hold

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One relation between two frames of any bodies from a moment on, with the bearings, balance, base and wishes that the author gives for that moment. The compiler finds the pose, the way there and which side gives way.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Frames, seconds, end of the hold, stance and every field of the relation are parameters. The only thing added is that the free side, the root and the further frames set out at the begin of the act. The approach of the relation may say otherwise.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

At two lengths of an arm a cube lies still until it is taken, stays in the grip and reaches its goal. Where a contact leaves a place open, the base decides at two turns how the arm stands. Bearings, root and further frames are declared in no test here. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.rest

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

`hold` with the second site seen from inside, so that two outward normals oppose each other.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The half turn between the two sites follows from what a normal is and from no body.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A cube comes down on a table and stays upright on it. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.bear

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One relation for each end that bears, a goal on the reserve before the bodies tip over, and the wishes of the author for the pose. The compiler places the body on these ends.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Ends, seconds, balanced bodies and pose are parameters. An empty list of balanced bodies asks for no balance.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A cube stands still under its weight. No body with joints is borne here, and no refusal of an impossible balance is tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.handOver

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Two relations with one thing that overlap, and a wish for the place where it changes hands. Either side may be an end of a body or a place.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Both holders, the second, the overlap, the place and the stance are parameters. A giver that is `null` is held by a statement of the author.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A cube goes from one arm to another arm that faces it, with both holds read before, during and after the overlap. A change without a stated giver is not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.slide

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One relation whose open directions the author names, and one path along them. The compiler lays the way and finds the poses.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Points, attitude, pace, seconds and directions are parameters. No direction is opened by the builder.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The tip of an arm goes from one point of a table to another one and stays at its height. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.roll

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One relation of the kind that joins surfaces, with its turns open, and an optional path. Rolling without slipping is the law of the relation.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Surfaces, way and seconds are parameters. The open turns follow from the meaning of the word and a stated one wins.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A wheel turns by its way over its radius. A wheel that weight alone drives is not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.press

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A run of short relations of one end with a list of places. The compiler finds the ways between them.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Places, seconds, force and distance before and after a touch are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

One end touches three places at their seconds and is lifted between them. A stated force is not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.drive

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One relation between an end and a thing, and keys on one joint of the thing. The end goes with the joint.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Joint, values, seconds and pace are parameters. The comment says that no force is found.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A door goes to two angles, and the arm stays at its handle. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false
