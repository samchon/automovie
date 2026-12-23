# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.add

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Angles are laid over whatever the body does. The sum and its limits are checked by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The angles are not added to anything here.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A pulse at the wrist is zero at both ends and the stated angle at its peak, over a standing body, over a moving one and on a body of other proportions, alike on a second run. An angle out of range is refused.

- satisfied: true

# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.exercise

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Shapes with a lift of their own are keyed over the entry, and shapes that are borne become a support. Which of the two is declared follows from whether `support` is there, and the types say so.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The keys are rearranged for the form that is chosen. The root stays at zero because the lift is given.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A free lift grows with its share of stature. A borne one lowers the hips of two bodies over soles that stay. The declared forms are compared as well.

- satisfied: true

# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.keys

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Postures of the whole body are passed in order. Between them the compiler interpolates, and with a surface it lets the lowest part rest there.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The list is the author's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The root goes the authored way and the head bends by the authored angle on two bodies of other proportions, alike on every run, and keys out of order are refused.

- satisfied: true

# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.root

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Only the root follows the keys. Joints are left to other operations.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It names one channel.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The root moves in the entry's frame by the same metres on two bodies of other proportions while the head keeps its angle. Keys are refused by the same rule as those of `keys`, whose suite asks for it.

- satisfied: true
