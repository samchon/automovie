# src/primitives/human/authoring/grooming/AutoMovieMotionHumanGrooming.ts#AutoMovieMotionHumanGrooming.draw

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A garment in the hand goes through the author's poses in a frame. The hand's offset from its grip is held by the custody operation.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It is the custody move under the word used for cloth.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two unlike people draw a pinched jacket, one to the left and one to the right, and its edge has to go the way it is told while the hand keeps it. A garment that nobody holds is refused. How the cloth folds is outside of what the cases ask.

- satisfied: true

# src/primitives/human/authoring/grooming/AutoMovieMotionHumanGrooming.ts#AutoMovieMotionHumanGrooming.fingers

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A named shape is held by the fingers while they gather or smooth. What each joint does in that shape is the hand compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The props pass to the hand's own shape.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

In both hair cases the middle finger has to lie folded from the temple until the hand lets go, on either hand. Other shapes and the extra curl are not told apart, and no shape is refused here.

- satisfied: false

# src/primitives/human/authoring/grooming/AutoMovieMotionHumanGrooming.ts#AutoMovieMotionHumanGrooming.head

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A region of the performer's own head and a kind of contact are named, for fingertips, a palm or a tool. The reach to it is solved on this head. A wipe is stated as two places on the skin, on the plane that touches it, until the engine takes a path on a surface.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Everything is handed on. The default way of a wipe is the rule of `Reach.wipe`.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A fingertip of either hand has to be at the temple and then at the ear of two unlike people. A wipe, a palm laid over a region and a tool are played by the reach's own suite and by the grooming template, not through this function.

- satisfied: false

# src/primitives/human/authoring/grooming/AutoMovieMotionHumanGrooming.ts#AutoMovieMotionHumanGrooming.pinch

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A precision grip on a garment's site which takes the garment into the hand. The digits and the custody are the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The words `precision` and `take` are what pinching cloth means, and the freedom stays the author's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The garment cases close such a pinch before they draw, and the hand has to hold the jacket to the end on two unlike people. A garment that is not there is refused. A left hand, a release, a way back and a freedom are not played.

- satisfied: false

# src/primitives/human/authoring/grooming/AutoMovieMotionHumanGrooming.ts#AutoMovieMotionHumanGrooming.sweep

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A surface of the hand or a tool follows a contour laid out in a live frame. The arm behind it is solved.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Points of the contour are neither smoothed nor resampled.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A fingertip of either hand has to go the length of the contour along the head of two unlike people, and a contour that leaves the arm's reach is refused. A palm and a tool on a contour are the trace's own suite's.

- satisfied: true
