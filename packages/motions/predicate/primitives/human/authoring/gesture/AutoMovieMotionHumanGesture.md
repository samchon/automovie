# src/primitives/human/authoring/gesture/AutoMovieMotionHumanGesture.ts#AutoMovieMotionHumanGesture.emblemPose

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The arm holds a surface of the hand at a place and the digits show an emblem during the hold. Travel times are given as measured reaches unless the author sets them.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The preparation's length is a relation to the arm's way, not a figure. The bends of the digits come from `EMBLEM_DIGIT_POSES`, a table of joint angles for contacts and shapes that a hand of other proportions would close differently. It waits for the engine to close digits until they touch what is named.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Each hand shows a V at a place of the world. The palm must lie on the place and face ahead, the two fingers must stand up and apart with the third below them, and the hand must be back at the end.

- satisfied: true

# src/primitives/human/authoring/gesture/AutoMovieMotionHumanGesture.ts#AutoMovieMotionHumanGesture.prepareStroke

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Each named gesture is put together from reaches, strokes, emblems and added angles over the same four phases. The arms and the durations of the travels are solved by the compiler. The part that waits is the rub of a fingertip: `skinPlace` states its two ends on the plane that touches the skin, because the engine takes no path stated on a surface.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Repetitions are declared as a count at a pace, and mirrored signs follow the side. No reach time or joint pose is computed. A switch over the names of gestures still picks the pieces, though an author can hand in a whole stroke of their own under any name. The `@todo` at `prepareStroke` waits for a general play of frame goals, a path and three events. `FIST_PUMP_ATTITUDE` holds two attitudes of the hand, which an author can replace.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The gesture feature cases play all 22 kinds, and each kind must show its own meaning: the place of the hand, the way its palm faces, the skin it touches, or how far every repetition carries it and that it comes back. The suite checks the clock of joined palms, the author's own seconds, a pump on both sides of two bodies and that a finished stroke is returned as it is.

- satisfied: true
