# src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.ts#AutoMovieMotionHumanEntry.free

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares an entry requirement that the listed hands hold nothing and bear nothing as an entry requirement record for AutoMovieMotionHumanBase.entered, which the Motion compiler evaluates against the entry.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body returns the literal free requirement holding the supplied sides and performs no arithmetic or helper call; custody state is read only by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"planted, held, free and partner build entry requirements that admit in human programs"` in `packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.test.ts` verifies `AutoMovieMotionHumanEntry.free` builds its entry requirement and admits it through `AutoMovieCompiler.motion.program`.
