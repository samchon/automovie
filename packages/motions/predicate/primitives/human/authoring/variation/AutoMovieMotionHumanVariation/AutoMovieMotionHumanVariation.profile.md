# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.profile

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Declares a cohort profile query { type: "profile", props } or binds it through src/compiler/AutoMovieMotionVariationCompiler.ts#AutoMovieMotionVariationCompiler.compile for the performer's body.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.profile builds the literal query or dispatches it to AutoMovieMotionVariationCompiler; the gait, stoop, width, speed and proportions are computed only there.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"coordination and profile declare variation queries"` in `packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts` imports `AutoMovieMotionHumanVariation` from `@automovie/motions` and verifies `profile({ kind: "child", age: 8 })` returns `{ type: "profile", props }`. Compiler playback consumption of profile queries is not exercised by this unit test.
