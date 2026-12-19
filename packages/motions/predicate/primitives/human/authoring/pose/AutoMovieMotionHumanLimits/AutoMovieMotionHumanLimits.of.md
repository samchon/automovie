# src/primitives/human/authoring/pose/AutoMovieMotionHumanLimits.ts#AutoMovieMotionHumanLimits.of

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the body's joint ranges as src/compiler/AutoMovieMotionPoseCompiler.ts#AutoMovieMotionPoseCompiler compiles the `limits` query for the occurrence's context; the primitive computes nothing.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanLimits.of is one call to AutoMovieMotionPoseCompiler.compile({ type: "limits" }). Reading the skeleton's constraints belongs to the pose compiler, the same reader its joint-limit service uses; the primitive holds no reader.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanLimits.of gives the joint ranges of the performer's own body. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanLimits.test.ts ("of reads the body's joint ranges and follows a narrowed body") asserts the average body's left elbow flexes from at most 0 to above 0 and both upper arms have ranges, and that for a body whose left elbow AutoMovieMotionHumanBody.narrow limits to flexion 30, abduction 0 and twist 45, of reads exactly those maxima while the right elbow keeps a flexion above 30.
