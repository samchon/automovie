# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.swing

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares swinging the body about fixed grips under gravity as a swing operation carrying the authored grips, amplitude, window, draw, shapes and release for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function returns the literal swing declaration with the caller props unchanged without helper calls; pendulum timing, poses and release motion are compiler work.
