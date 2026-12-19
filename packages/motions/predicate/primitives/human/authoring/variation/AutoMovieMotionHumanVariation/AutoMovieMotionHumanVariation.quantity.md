# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.quantity

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanPhasesRanged declaration { type: "range", ...props }; the Motion compiler's variation service settles it at the performer's skill wherever an operation takes a number or a phase length.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.quantity spreads the caller's range and repeat under the range tag; it reads no skill and draws no scatter.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.quantity varies a measured quantity with skill. The public SDK test packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts ("quantity declares a range the compiler settles at each skill, reports with its source and redraws by repeat") asserts the declaration, compiles it as a phase length through AutoMovieMotionCompiler.human and asserts a novice-2 elite-4 range lasts 2 s at skill 0 and 4 s at skill 1, that the motion's variations report exactly { key, value 2, source }, and that a scattered range with no style gives the same seconds for the same seed and repeat and different seconds for repeat 1.
