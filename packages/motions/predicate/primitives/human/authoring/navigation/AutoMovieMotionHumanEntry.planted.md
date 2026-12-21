# src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.ts#AutoMovieMotionHumanEntry.planted

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares an entry requirement that the named feet bear at entry, defaulting to both feet, as an entry requirement record for AutoMovieMotionHumanBase.entered, which the Motion compiler evaluates.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body returns the literal planted requirement with the supplied sides or its fixed both-feet default and calls no helper; no support state is read here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"planted, held, free and partner build entry requirements that admit in human programs"` in `packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.test.ts` verifies `AutoMovieMotionHumanEntry.planted` builds its entry requirement and admits it through `AutoMovieCompiler.motion.program`.
