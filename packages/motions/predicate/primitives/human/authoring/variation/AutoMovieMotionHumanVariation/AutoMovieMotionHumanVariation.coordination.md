# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.coordination

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Declares a chain coordination query { type: "coordination", props } or binds it through src/compiler/AutoMovieMotionVariationCompiler.ts#AutoMovieMotionVariationCompiler.compile for the occurrence's skill.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.coordination builds the literal query or dispatches it to AutoMovieMotionVariationCompiler, which calls the Motion compiler's varyCoordination service; gains, delays and coupling are computed only there.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.coordination gives a segment chain's gains, delays and coupling at the performer's skill. The public SDK test packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts ("coordination binds a chain's gains, delays and coupling at skill through the variation compiler, a discipline replacing the mechanisms") asserts for three segments over 2 s at skill 0 and 1 the gains 1, 1 - freezing/2 and 1 - freezing, the delays 0, 2 lag and 4 lag and the coupling of the generic mechanisms at that skill, with uses freezing, lag and coupling; that the declared query compiled by AutoMovieMotionVariationCompiler equals the bound form; and that a discipline's freezing 0.2, lag 0.1 and coupling 0.5 give four segments gains 1 - 0.2/3 and 0.8, delays 0.1 and 0.3 and coupling 0.5.
