# src/primitives/human/authoring/pose/AutoMovieMotionHumanLimits.ts#AutoMovieMotionHumanLimits.of

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Reads the body's joint ranges into an IAutoMovieMotionHumanLimits record through src/internal/reach-range/readHumanLimits.ts#readHumanLimits, which inspects the registered skeleton's declared constraints for each bone.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanLimits.of calls compiler-shared readHumanLimits, which uses humanRangeConstraintOf and humanRangeConstraintAxes to transcribe the skeleton's constraint records into limits data; it performs no solve and the same reader is used by the compiler's joint-limit service.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanLimits.of gives the joint ranges of the performer's own body. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanLimits.test.ts ("of reads the body's joint ranges and follows a narrowed body") asserts the average body's left elbow flexes from at most 0 to above 0 and both upper arms have ranges, and that for a body whose left elbow AutoMovieMotionHumanBody.narrow limits to flexion 30, abduction 0 and twist 45, of reads exactly those maxima while the right elbow keeps a flexion above 30.
