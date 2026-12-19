# src/primitives/human/authoring/pose/AutoMovieMotionHumanLimits.ts#AutoMovieMotionHumanLimits.of

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Reads the body's joint ranges into an IAutoMovieMotionHumanLimits record through src/internal/reach-range/readHumanLimits.ts#readHumanLimits, which inspects the registered skeleton's declared constraints for each bone.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanLimits.of calls compiler-shared readHumanLimits, which uses humanRangeConstraintOf and humanRangeConstraintAxes to transcribe the skeleton's constraint records into limits data; it performs no solve and the same reader is used by the compiler's joint-limit service.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanLimits.of declares: Reads the body's joint ranges into an IAutoMovieMotionHumanLimits record through src/internal/reach-range/readHumanLimits.ts#readHumanLimits, which inspects the registered skeleton's declared constraints for each bone. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
