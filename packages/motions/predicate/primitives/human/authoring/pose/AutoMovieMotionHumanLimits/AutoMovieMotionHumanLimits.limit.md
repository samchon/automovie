# src/primitives/human/authoring/pose/AutoMovieMotionHumanLimits.ts#AutoMovieMotionHumanLimits.limit

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the signed clinical range limit or null for a bone and motion from src/internal/reach-range/prepareHumanRangeLimit.ts#prepareHumanRangeLimit, reading AutoMovieCoreDefaultHumanoidRom's default joint data.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanLimits.limit calls prepareHumanRangeLimit, a table lookup that selects flexion, abduction or twist max/min from the Core default humanoid ROM and returns null for locked or zero axes; it evaluates no body pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanLimits.limit gives one clinical end of a joint's range, or null where the joint has none. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanLimits.test.ts ("limit reads the signed clinical end and answers null for a locked or zero end") asserts the left elbow's flexion equals the default ROM's flexion maximum, external and internal rotation its twist maximum and minimum with their signs (positive, positive and negative), and extension and abduction null.
