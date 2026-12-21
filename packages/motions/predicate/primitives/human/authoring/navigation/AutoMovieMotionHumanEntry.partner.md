# src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.ts#AutoMovieMotionHumanEntry.partner

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares an entry requirement that another performer takes part as an entry requirement record holding the authored partner subject for AutoMovieMotionHumanBase.entered, which the Motion compiler checks.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function builds the literal partner requirement array from its props and returns it directly; it calls no helper and performs no scene lookup.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"planted, held, free and partner build entry requirements that admit in human programs"` in `packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.test.ts` verifies `AutoMovieMotionHumanEntry.partner` builds its entry requirement and admits it through `AutoMovieCompiler.motion.program`.
