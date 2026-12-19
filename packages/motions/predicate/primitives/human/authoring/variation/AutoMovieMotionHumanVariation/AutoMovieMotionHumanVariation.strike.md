# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.strike

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns a scattered target declaration { type: "scattered", of, scatter: { type: "region", ...props } } for a frame target, or settles the strike tangent through src/internal/motion-compiler/variation/varyStrike.ts#varyStrike for the occurrence.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.strike emits the literal region scatter declaration when given a target, otherwise delegates to the Motion compiler's varyStrike service; tangent sampling and manner refusal stay in the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.strike declares: Returns a scattered target declaration { type: "scattered", of, scatter: { type: "region", ...props } } for a frame target, or settles the strike tangent through src/internal/motion-compiler/variation/varyStrike.ts#varyStrike for the occurrence. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
