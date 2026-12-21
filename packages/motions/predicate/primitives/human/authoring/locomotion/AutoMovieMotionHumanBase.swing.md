# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.swing

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares swinging the body about fixed grips under gravity as a swing operation carrying the authored grips, amplitude, window, draw, shapes and release for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function returns the literal swing declaration with the caller props unchanged without helper calls; pendulum timing, poses and release motion are compiler work.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"movement, apparatus, climbing, rolling and swimming base builders declare valid operations"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` exercises `AutoMovieMotionHumanBase.swing` via `prepareSwing` and admits it through `AutoMovieCompiler.motion.program`. Played apparatus swinging is exercised in `packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanApparatus.test.ts`.
