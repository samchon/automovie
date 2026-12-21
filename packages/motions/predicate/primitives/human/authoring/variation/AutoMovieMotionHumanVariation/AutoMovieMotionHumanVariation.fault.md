# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.fault

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanQuantityFault declaration { type: "fault", ...props }; the Motion compiler's variation service settles the fault's weight and chance from the discipline at the performer's skill.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.fault spreads the key and discipline under the fault tag; it looks up no fault and draws nothing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"quantity, between, choice, fault, accuracy, transport, anticipation and reaction declare phase lengths that admit in programs"` in `packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts` imports `AutoMovieMotionHumanVariation` from `@automovie/motions`, verifies `fault` emits a `fault` phase length, and admits it through `AutoMovieCompiler.motion.program`.
