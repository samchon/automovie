# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.reaction

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanQuantityReaction declaration { type: "latency", ...props }; the Motion compiler's variation service draws the reaction time for the sense, stimulus and repeat.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.reaction spreads the sense, stimulus, repeat and discipline under the latency tag; it draws nothing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"quantity, between, choice, fault, accuracy, transport, anticipation and reaction declare phase lengths that admit in programs"` in `packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts` imports `AutoMovieMotionHumanVariation` from `@automovie/motions`, verifies `reaction` emits a `latency` phase length, and admits it through `AutoMovieCompiler.motion.program`.
