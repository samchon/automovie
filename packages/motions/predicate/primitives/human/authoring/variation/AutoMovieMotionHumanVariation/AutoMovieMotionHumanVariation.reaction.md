# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.reaction

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanQuantityReaction declaration { type: "latency", ...props }; the Motion compiler's variation service draws the reaction time for the sense, stimulus and repeat.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.reaction spreads the sense, stimulus, repeat and discipline under the latency tag; it draws nothing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.reaction gives how long a performer takes to answer a stimulus. The public SDK test packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts ("reaction declares a latency the compiler draws for its sense and stimulus, replayed by seed and redrawn by repeat") compiles it as a phase length and asserts a heard clap lasts a positive time that repeats for the same seed, reports only the generic heard reaction key and differs for a bell; a discipline's heard range of 0.3 to 0.1 s gives 0.3 s at skill 0 and 0.1 s at skill 1; and a scattered range gives repeats 0 and 1 different times.
