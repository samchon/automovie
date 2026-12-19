# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.transport

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPhasesTransport declaration { type: "transport", ...props } or settles the free movement time through src/internal/motion-compiler/variation/varyTransport.ts#varyTransport.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.transport emits the literal transport declaration or calls the Motion compiler's varyTransport service; travel estimation and refusal checks are computed only by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.transport declares a free-movement phase declaration or settles its Fitts-law transport time to the free tolerance. The public SDK test 'times a free movement by Fitts's law to the free tolerance with no scatter' in packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts verifies the duration formula, zero scatter, skill ordering and refusal of negative distance.
