# src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.ts#AutoMovieMotionHumanEntry.free

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares an entry requirement that the listed hands hold nothing and bear nothing as an entry requirement record for AutoMovieMotionHumanBase.entered, which the Motion compiler evaluates against the entry.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body returns the literal free requirement holding the supplied sides and performs no arithmetic or helper call; custody state is read only by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanEntry.free declares: It declares an entry requirement that the listed hands hold nothing and bear nothing as an entry requirement record for AutoMovieMotionHumanBase.entered, which the Motion compiler evaluates against the entry. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
