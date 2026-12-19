# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.strike

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns a scattered target declaration { type: "scattered", of, scatter: { type: "region", ...props } } for a frame target, or settles the strike tangent through src/internal/motion-compiler/variation/varyStrike.ts#varyStrike for the occurrence.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.strike emits the literal region scatter declaration when given a target, otherwise delegates to the Motion compiler's varyStrike service; tangent sampling and manner refusal stay in the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.strike returns a scattered strike-region target declaration for a frame target or settles a strike tangent for an occurrence. The public SDK test 'draws a strike tangent within the region radius, at the centre without variation and refusing bad manner' in packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts verifies tangent placement within the region radius, zero scatter at centre and refusal of invalid manner input.
