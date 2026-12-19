# src/primitives/human/authoring/pose/AutoMovieMotionHumanLimits.ts#AutoMovieMotionHumanLimits.of

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Reads the body's joint ranges into an IAutoMovieMotionHumanLimits record through src/internal/reach-range/readHumanLimits.ts#readHumanLimits, which inspects the registered skeleton's declared constraints for each bone.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanLimits.of calls compiler-shared readHumanLimits, which uses humanRangeConstraintOf and humanRangeConstraintAxes to transcribe the skeleton's constraint records into limits data; it performs no solve and the same reader is used by the compiler's joint-limit service.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanLimits.of declares: Reads the body's joint ranges into an IAutoMovieMotionHumanLimits record through src/internal/reach-range/readHumanLimits.ts#readHumanLimits, which inspects the registered skeleton's declared constraints for each bone. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanLimits.test.ts ("of reads the body's joint ranges and follows a narrowed body") calls of on a fixture body, checks lower-arm and both upper-arm ranges are present, narrows the left lower arm, and checks of returns the narrowed flexion, abduction and twist maxima while the opposite arm keeps its wider body range.
