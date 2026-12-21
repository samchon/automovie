# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.coordination

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Declares a chain coordination query { type: "coordination", props } or binds it through src/compiler/AutoMovieMotionVariationCompiler.ts#AutoMovieMotionVariationCompiler.compile for the occurrence's skill.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.coordination builds the literal query or dispatches it to AutoMovieMotionVariationCompiler, which calls the Motion compiler's varyCoordination service; gains, delays and coupling are computed only there.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"coordination and profile declare variation queries"` in `packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts` imports `AutoMovieMotionHumanVariation` from `@automovie/motions` and verifies `coordination({ segments: 3, duration: 2 })` returns `{ type: "coordination", props: { segments: 3, duration: 2 } }`. Compiler playback consumption of coordination queries is not exercised by this unit test.
