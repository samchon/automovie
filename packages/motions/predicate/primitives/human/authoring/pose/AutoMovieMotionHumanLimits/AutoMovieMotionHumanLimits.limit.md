# src/primitives/human/authoring/pose/AutoMovieMotionHumanLimits.ts#AutoMovieMotionHumanLimits.limit

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the signed clinical range limit, or null, for a bone and motion as src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler compiles the `limit` query; the primitive passes the bone and motion to the compiler and computes nothing.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanLimits.limit is one call to AutoMovieMotionPoseCompiler.compile({ type: "limit" }). The range lookup belongs to the pose compiler; the primitive holds no table read.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanLimits.limit gives one clinical end of a joint's range, or null where the joint has none. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanLimits.test.ts ("limit reads the signed clinical end and answers null for a locked or zero end") asserts the left elbow's flexion equals the default ROM's flexion maximum, external and internal rotation its twist maximum and minimum with their signs (positive, positive and negative), and extension and abduction null.
