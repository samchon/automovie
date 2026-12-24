# src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.aim

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A bone or held prop, an axis and a target are named. The joints from the stated root on are to turn until the axis points there. The compiler has no law for a pointed axis that stands alone and refuses it; the `@todo` at the function waits for one.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

No angle towards the target is computed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The line ahead of the head points at a place to the left and to the right while it is held, and is let go, on two bodies. A place straight behind is refused. The case fails until the compiler has the law, and only then does the refusal speak of the neck. A held prop is not pointed.

- satisfied: false

# src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.at

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A target and the parts that may help are stated. Latency, speed and the shares of eyes, head and trunk are decided by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

For a quiet eye the arrival gets its usual name, and that is the only addition.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies bring both eyes onto a place to either side, with a still head when the eyes look alone and a turned one when all may join. A place outside of the stated field is refused.

- satisfied: true

# src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.glances

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A talk between two is a talk in a group where every turn is addressed to the one partner. The dwell times are drawn by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It adds the addressee to each turn.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Its output is compared with that of `groupGlances`, and both are played on an average and a small body, where the eyes have to reach the face as a turn opens.

- satisfied: true

# src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.groupGlances

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

For each turn the habit of a speaker or of a listener is chosen for this person, with a face to look at. The alternation inside a turn is drawn by seed in the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Choosing by who speaks is a lookup of roles. Mean dwells are the author's habit.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The first turn must send the speaker's eyes to the addressee and the second the listener's to the speaker, in the declaration as well as on played bodies.

- satisfied: true

# src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.tilt

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A roll to one shoulder within a window is stated on top of whatever the head does. The neck and head share it in the compiler. A roll past their range is cut without a word; the `@todo` at the function waits for a goal whose shortfall is reported.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The degrees may stay a range, to be read by skill later.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two bodies tilt to either side: the ear on that side comes down by what the degrees ask, the head turns by the yaw beside it, and both are given back. A tilt past the neck must be refused, and that part fails while the compiler cuts it silently.

- satisfied: true
