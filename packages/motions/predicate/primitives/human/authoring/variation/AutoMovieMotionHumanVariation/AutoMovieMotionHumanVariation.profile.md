# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.profile

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Declares a variation profile query { type: "profile", props } or binds the cohort profile through src/compiler/AutoMovieMotionVariationCompiler.ts#AutoMovieMotionVariationCompiler.compile for the occurrence's body.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.profile returns the literal profile query or dispatches it to AutoMovieMotionVariationCompiler, which invokes the Motion compiler's prepareVariationProfile service; body-bound proportions are computed only in the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.profile declares a variation profile query or binds a cohort profile for an occurrence's body. The public SDK test 'binds and declares a cohort profile, including its gait and refusal of unmeasured cohorts' in packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts verifies cohort selection, gait and reported mechanism use plus refusal of an unmeasured cohort.
