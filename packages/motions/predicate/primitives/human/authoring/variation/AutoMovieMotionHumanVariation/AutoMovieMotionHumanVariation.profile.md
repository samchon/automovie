# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.profile

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Declares a cohort profile query { type: "profile", props } or binds it through src/compiler/AutoMovieMotionVariationCompiler.ts#AutoMovieMotionVariationCompiler.compile for the performer's body.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.profile builds the literal query or dispatches it to AutoMovieMotionVariationCompiler; the gait, stoop, width, speed and proportions are computed only there.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.profile gives a measured cohort's gait and proportions for the performer. The public SDK test packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts ("profile binds a measured cohort through the variation compiler and refuses a cohort no study measured") asserts the query for an eight-year-old child, that the bound profile has positive speed, width, step length and proportions with at least two cited uses, that the declared query compiled by AutoMovieMotionVariationCompiler gives the same speed, stoop, width, proportions, uses and step, and that an elderly age of 100, a pregnancy week of 20 and an obese BMI of 20 are refused on age, week and bmi.
