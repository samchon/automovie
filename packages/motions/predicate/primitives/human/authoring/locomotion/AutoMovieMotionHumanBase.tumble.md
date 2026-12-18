# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.tumble

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares turning the body over the ground about its length, side axis or a support as a tumble operation carrying the authored axis, turns or rolled place, window, shape, pivot and slope for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It wraps the supplied props in the literal tumble declaration and calls no helper; the compiler computes the rolling trajectory, ground contact and settlement.
