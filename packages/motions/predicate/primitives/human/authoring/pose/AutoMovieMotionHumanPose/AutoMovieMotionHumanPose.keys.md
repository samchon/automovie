# src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.ts#AutoMovieMotionHumanPose.keys

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanPartPoseKeys declaration { type: "poseKeys", props }; the Motion compiler's poseKeys operation fits the keyed whole-body postures when AutoMovieMotionCompiler.human compiles the action.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPose.keys wraps the caller's keys, frame and channels under the poseKeys tag; key paths, tangents and range checks are computed only in the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPose.keys passes the body through key postures. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanPose.test.ts ("keys declares postures the compiled body passes through at their instants, the same on every compile and continuous between") compiles a start key and an end key 0.4 m along X, 0.1 m higher, turned 30 degrees with the head flexed 20 degrees, and asserts the read root, yaw and head flexion equal each key at 0 s and 1 s, a second compile reads the same root and yaw at five instants, the root moves less than 1 mm in 0.1 ms at the middle and rests at the start. "keys is refused through the compiler for keys out of order, a limb goal that moves and a joint past its range" asserts the parameter axes keys[1].time, keys[1].posture.limbs and keys[1].posture.
