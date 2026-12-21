# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.tumble

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares turning the body over the ground about its length, side axis or a support as a tumble operation carrying the authored axis, turns or rolled place, window, shape, pivot and slope for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It wraps the supplied props in the literal tumble declaration and calls no helper; the compiler computes the rolling trajectory, ground contact and settlement.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"movement, apparatus, climbing, rolling and swimming base builders declare valid operations"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` exercises `AutoMovieMotionHumanBase.tumble` via `prepareLogRoll` and admits it through `AutoMovieCompiler.motion.program`. Played long-axis and transverse rolls are exercised by the passing test `"both transverse turns pass over the back before returning to the feet"` in `packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.test.ts`.
