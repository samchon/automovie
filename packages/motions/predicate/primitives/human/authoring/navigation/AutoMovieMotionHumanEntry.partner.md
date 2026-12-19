# src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.ts#AutoMovieMotionHumanEntry.partner

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares an entry requirement that another performer takes part as an entry requirement record holding the authored partner subject for AutoMovieMotionHumanBase.entered, which the Motion compiler checks.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function builds the literal partner requirement array from its props and returns it directly; it calls no helper and performs no scene lookup.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanEntry.partner declares: It declares an entry requirement that another performer takes part as an entry requirement record holding the authored partner subject for AutoMovieMotionHumanBase.entered, which the Motion compiler checks. The public SDK test packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.test.ts ("partner requires the named performer and refuses a missing one") verifies AutoMovieMotionHumanEntry.partner through AutoMovieMotionCompiler.human: an entered base requiring partner b admits a context with that staged partner, while a context without partner b is refused on a participant axis with its reason.
