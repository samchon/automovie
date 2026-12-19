# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.transport

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPhasesTransport declaration { type: "transport", ...props } or settles the free movement time through src/internal/motion-compiler/variation/varyTransport.ts#varyTransport.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.transport emits the literal transport declaration or calls the Motion compiler's varyTransport service; travel estimation and refusal checks are computed only by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.transport declares: Returns an IAutoMovieMotionHumanPhasesTransport declaration { type: "transport", ...props } or settles the free movement time through src/internal/motion-compiler/variation/varyTransport.ts#varyTransport. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
