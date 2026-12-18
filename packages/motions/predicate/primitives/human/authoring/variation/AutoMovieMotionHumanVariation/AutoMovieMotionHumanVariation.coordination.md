# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.coordination

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Declares a chain coordination query { type: "coordination", props } or binds it through src/compiler/AutoMovieMotionVariationCompiler.ts#AutoMovieMotionVariationCompiler.compile for the occurrence's skill.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.coordination builds the literal query or dispatches it to AutoMovieMotionVariationCompiler, which calls the Motion compiler's varyCoordination service; gains, delays and coupling are computed only there.
