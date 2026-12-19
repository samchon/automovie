# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.brace

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a wide lowered brace against a force as a brace operation carrying the authored set instant, target, pads and anticipation balance for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function returns the literal brace declaration combining the supplied props and anticipation record without helper calls or stance fitting; the compiler solves the braced stance.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.brace declares: It declares a wide lowered brace against a force as a brace operation carrying the authored set instant, target, pads and anticipation balance for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("brace sets a lowered wide stance and carries the authored anticipation target") verifies AutoMovieMotionHumanBase.brace through AutoMovieMotionCompiler.human: the compiled brace sets its authored set event into a lowered braced stance with finite continuous root motion and joints inside the rig's range, repeats identically on a second compilation, and refuses an invalid set instant.
