# src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.ts#AutoMovieMotionHumanEntry.base

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares an entry requirement that the action start from one of the listed base kinds as an entry requirement record for support in AutoMovieMotionHumanBase.entered, which the Motion compiler checks against the entered body.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function returns the literal base requirement object holding the supplied kinds array and calls no helper or body query.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanEntry.base declares: It declares an entry requirement that the action start from one of the listed base kinds as an entry requirement record for support in AutoMovieMotionHumanBase.entered, which the Motion compiler checks against the entered body. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
