# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.tumble

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares turning the body over the ground about its length, side axis or a support as a tumble operation carrying the authored axis, turns or rolled place, window, shape, pivot and slope for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It wraps the supplied props in the literal tumble declaration and calls no helper; the compiler computes the rolling trajectory, ground contact and settlement.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.tumble declares: It declares turning the body over the ground about its length, side axis or a support as a tumble operation carrying the authored axis, turns or rolled place, window, shape, pivot and slope for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("tumble rolls a lying body about its length and refuses another axis") verifies AutoMovieMotionHumanBase.tumble through AutoMovieMotionCompiler.human: a long-axis half turn rotates the lying posture with deterministic continuous in-range motion, while a transverse axis is refused on the axis axis and a risen instant is refused on the risen axis.
