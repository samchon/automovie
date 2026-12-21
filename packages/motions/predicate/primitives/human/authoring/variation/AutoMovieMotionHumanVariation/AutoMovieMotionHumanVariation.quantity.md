# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.quantity

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanPhasesRanged declaration { type: "range", ...props }; the Motion compiler's variation service settles it at the performer's skill wherever an operation takes a number or a phase length.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.quantity spreads the caller's range and repeat under the range tag; it reads no skill and draws no scatter.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"quantity, between, choice, fault, accuracy, transport, anticipation and reaction declare phase lengths that admit in programs"` in `packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts` imports `AutoMovieMotionHumanVariation` from `@automovie/motions`, verifies `quantity` emits a `range` phase length, and admits it through `AutoMovieCompiler.motion.program`.
