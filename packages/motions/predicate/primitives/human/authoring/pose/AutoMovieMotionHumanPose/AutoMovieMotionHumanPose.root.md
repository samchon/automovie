# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.root

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartPoseKeys declaration whose channels are only the root; the Motion compiler's poseKeys operation fits the keyed root path when AutoMovieMotionCompiler.human compiles the action.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.root copies the caller's keys and frame into a poseKeys declaration and sets its channels to the root; it interpolates, places and checks nothing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.root declares keys that move only the root. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("root declares keys that write only the root channel: the compiled body follows them, faster off a key with a velocity") asserts the declaration's channels are exactly the root, compiles world keys through AutoMovieMotionCompiler.human, and asserts the read root sits on the first key at 0 s and on the last at 1 s while the head joint keeps its entered angle; a start velocity carries the root further by 0.01 s; and entry-frame keys compiled for a body entered at x = 2 end at the entered x and 0.5 m ahead of the entered z. The test "root is refused through the compiler for keys out of order" asserts a repeated key instant is refused as a parameter finding on keys[1].time.
