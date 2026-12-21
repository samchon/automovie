# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.transport

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanPhasesTransport phase length { type: "transport", ...props }; the Motion compiler measures the travel and times the free movement at the performer's skill.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.transport spreads the reach under the transport tag; it applies no Fitts law and reads no skill.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"quantity, between, choice, fault, accuracy, transport, anticipation and reaction declare phase lengths that admit in programs"` in `packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts` imports `AutoMovieMotionHumanVariation` from `@automovie/motions`, verifies `transport` emits a `transport` phase length, and admits it through `AutoMovieCompiler.motion.program`.
