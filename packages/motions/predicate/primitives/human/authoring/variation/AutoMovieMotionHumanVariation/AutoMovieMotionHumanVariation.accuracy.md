# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.accuracy

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPhasesAimed declaration { type: "aimed", ...props } or settles the aimed movement through src/internal/motion-compiler/variation/varyAccuracy.ts#varyAccuracy for the occurrence's skill and draws.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.accuracy either emits the literal aimed length declaration or calls the Motion compiler's varyAccuracy service; travel timing, endpoint scatter and refusal checks are computed only by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.accuracy declares: Returns an IAutoMovieMotionHumanPhasesAimed declaration { type: "aimed", ...props } or settles the aimed movement through src/internal/motion-compiler/variation/varyAccuracy.ts#varyAccuracy for the occurrence's skill and draws. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
