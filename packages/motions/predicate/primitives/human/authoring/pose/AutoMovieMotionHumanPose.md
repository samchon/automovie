# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.add

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Angles are laid over whatever the body does. The sum and its limits are checked by the compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The angles are not added to anything here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A pulse at the wrist has to be zero at the start and full at its peak over a standing and a moving body, and an angle out of range is refused.

# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.exercise

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Shapes with an own lift are keyed over the entry, and shapes that need something to bear them become a support. The choice depends on what the author stated.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The keys are rearranged for the form that is chosen. The root stays at zero because the lift is given.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A free and a planted exercise are compared field by field. Neither is played by this suite.

# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.keys

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Postures of the whole body are passed in order. Between them the compiler interpolates, and with a surface it lets the lowest part rest there.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The list is the author's.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The root has to go 0.4 m along in a played film, alike on every run, and keys out of order are refused.

# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.root

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Only the root follows the keys. Joints are left to other operations.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It names one channel.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The root moves in the world's or in the entry's frame in the played film, while the head may not flex at all.
