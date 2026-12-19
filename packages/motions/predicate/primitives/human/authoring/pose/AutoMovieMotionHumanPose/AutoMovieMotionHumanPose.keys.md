# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.keys

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartPoseKeys declaration { type: "poseKeys", props } or prepares it through src/internal/motion-compiler/composition/preparePoseKeys.ts#preparePoseKeys; the Motion compiler fits the keyed whole-body postures.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.keys either emits the literal poseKeys declaration or hands the keys to the Motion compiler's preparePoseKeys service; key paths, tangents and range checks are computed only in the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.keys declares: Prepares key postures over a phase clock and returns tracks that hold authored root and joint values at their instants. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("keys and root hold authored values at their instants and stay deterministic") calls keys with start and end postures, compiles and evaluates the motion, checks root x/y, yaw and head flexion at both ends, checks repeated evaluation is deterministic and continuous between close times, and checks refusals for no keys, duplicate key times, authored limb IK and out-of-range head flexion with parameter findings at keys, keys[1].time, keys[1].posture.limbs and keys[1].posture.
