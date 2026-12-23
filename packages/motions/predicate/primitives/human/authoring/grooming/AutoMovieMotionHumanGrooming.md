# src/primitives/human/authoring/grooming/AutoMovieMotionHumanGrooming.ts#AutoMovieMotionHumanGrooming.draw

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A garment in the hand goes through the author's poses in a frame. The hand's offset from its grip is held by the custody operation.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It is the custody move under the word used for cloth.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The case `grooming-garment-pinch` draws a pinched garment. How the cloth folds is outside of what it asks.

# src/primitives/human/authoring/grooming/AutoMovieMotionHumanGrooming.ts#AutoMovieMotionHumanGrooming.fingers

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A named shape is held by the fingers while they gather or smooth. What each joint does in that shape is the hand compiler's.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The props pass to the hand's own shape.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Both grooming cases hold such a shape while the hand moves. Nothing asserts the shape by itself.

# src/primitives/human/authoring/grooming/AutoMovieMotionHumanGrooming.ts#AutoMovieMotionHumanGrooming.head

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A region of the performer's own head and a kind of contact are named, for fingertips, a palm or a tool. The reach to it is solved on this head. A wipe is stated as two places on the skin, on the plane that touches it, until the engine takes a path on a surface.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Everything is handed on. The default way of a wipe is the rule of `Reach.wipe`.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Tucking hair behind the ear is played by `grooming-hair-tuck`. The grooming template brings combs and brushes to the head with it.

# src/primitives/human/authoring/grooming/AutoMovieMotionHumanGrooming.ts#AutoMovieMotionHumanGrooming.pinch

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A precision grip on a garment's site which takes the garment into the hand. The digits and the custody are the compiler's.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The words `precision` and `take` are what pinching cloth means, and the freedom stays the author's.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The garment case closes such a pinch before it draws. A pinch that slips has not been declared.

# src/primitives/human/authoring/grooming/AutoMovieMotionHumanGrooming.ts#AutoMovieMotionHumanGrooming.sweep

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A surface of the hand or a tool follows a contour laid out in a live frame. The arm behind it is solved.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Points of the contour are neither smoothed nor resampled.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Fingers go along the head side in the hair case. A palm that brushes a sleeve is promised by the description alone.
