# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.root

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartPoseKeys declaration whose channels are only the root; the Motion compiler's poseKeys operation fits the keyed root path when `compiler.motion.prepare` compiles the performance.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.root copies the caller's keys and frame into a poseKeys declaration and sets its channels to the root; it interpolates, places and checks nothing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"root writes only the root channel in world or entry frames and leaves joints unchanged"` in `packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts` executes `AutoMovieMotionHumanPose.root` through `AutoMovieCompiler.motion.prepare` and verifies world/entry root translation without modifying joint angles.
