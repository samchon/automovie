# src/primitives/human/authoring/pose/AutoMovieMotionHumanLimits.ts#AutoMovieMotionHumanLimits.limit

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the signed clinical range limit or null for a bone and motion from src/internal/reach-range/prepareHumanRangeLimit.ts#prepareHumanRangeLimit, reading AutoMovieCoreDefaultHumanoidRom's default joint data.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanLimits.limit calls prepareHumanRangeLimit, a table lookup that selects flexion, abduction or twist max/min from the Core default humanoid ROM and returns null for locked or zero axes; it evaluates no body pose.
