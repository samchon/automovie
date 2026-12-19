# src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.ts#AutoMovieMotionHumanEntry.partner

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares an entry requirement that another performer takes part as an entry requirement record holding the authored partner subject for AutoMovieMotionHumanBase.entered, which the Motion compiler checks.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function builds the literal partner requirement array from its props and returns it directly; it calls no helper and performs no scene lookup.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanEntry.partner declares: It declares an entry requirement that another performer takes part as an entry requirement record holding the authored partner subject for AutoMovieMotionHumanBase.entered, which the Motion compiler checks. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
