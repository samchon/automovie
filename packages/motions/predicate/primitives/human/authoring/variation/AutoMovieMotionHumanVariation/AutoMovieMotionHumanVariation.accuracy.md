# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.accuracy

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPhasesAimed declaration { type: "aimed", ...props } or settles the aimed movement through src/internal/motion-compiler/variation/varyAccuracy.ts#varyAccuracy for the occurrence's skill and draws.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.accuracy either emits the literal aimed length declaration or calls the Motion compiler's varyAccuracy service; travel timing, endpoint scatter and refusal checks are computed only by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.accuracy declares an aimed phase or settles an aimed movement's Fitts-law duration and endpoint scatter. The public SDK test 'settles an aimed movement by Fitts's law and refuses negative distance or target' in packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts verifies duration and scatter by skill, the point-target tolerance, reproducible results, and refusals of negative distance or target at their paths.
