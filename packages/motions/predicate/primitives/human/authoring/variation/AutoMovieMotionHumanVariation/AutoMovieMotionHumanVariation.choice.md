# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.choice

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanQuantityChoice declaration { type: "choice", ...props }; the Motion compiler's variation service draws one weighted option per occurrence and key.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.choice spreads the caller's key, options and source under the choice tag; it weighs and draws nothing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"quantity, between, choice, fault, accuracy, transport, anticipation and reaction declare phase lengths that admit in programs"` in `packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts` imports `AutoMovieMotionHumanVariation` from `@automovie/motions`, verifies `choice` emits a `choice` phase length, and admits it through `AutoMovieCompiler.motion.program`.
