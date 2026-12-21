# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.keys

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanPartPoseKeys declaration { type: "poseKeys", props }; the Motion compiler's poseKeys operation fits the keyed whole-body postures when `compiler.motion.prepare` compiles the performance.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.keys wraps the caller's keys, frame and channels under the poseKeys tag; key paths, tangents and range checks are computed only in the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"keys moves the root and clinical joints through ordered keys, replays deterministically and refuses out-of-order keys"` in `packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts` executes `AutoMovieMotionHumanPose.keys` through `AutoMovieCompiler.motion.prepare`, verifies ordered root and joint key playback and determinism, and confirms out-of-order keys are refused.
