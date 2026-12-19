# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.coordination

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Declares a chain coordination query { type: "coordination", props } or binds it through src/compiler/AutoMovieMotionVariationCompiler.ts#AutoMovieMotionVariationCompiler.compile for the occurrence's skill.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.coordination builds the literal query or dispatches it to AutoMovieMotionVariationCompiler, which calls the Motion compiler's varyCoordination service; gains, delays and coupling are computed only there.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.coordination declares a chain coordination query or binds its settled value for an occurrence's skill and discipline. The public SDK test 'binds and declares chain coordination from skill and discipline mechanisms, refusing invalid chains' in packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts verifies skill- and discipline-driven coordination, deterministic replay, and refusal of invalid chains.
