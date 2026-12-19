# src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.ts#AutoMovieMotionHumanEntry.held

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares an entry requirement that a named prop is held in a hand as an entry requirement record carrying the authored prop and optional side for AutoMovieMotionHumanBase.entered, which the Motion compiler checks.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function wraps the supplied held props in a one-element array and returns the literal requirement object without calling helpers or reading custody state.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanEntry.held declares: It declares an entry requirement that a named prop is held in a hand as an entry requirement record carrying the authored prop and optional side for AutoMovieMotionHumanBase.entered, which the Motion compiler checks. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
