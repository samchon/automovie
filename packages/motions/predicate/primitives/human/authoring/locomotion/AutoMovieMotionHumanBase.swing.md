# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.swing

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares swinging the body about fixed grips under gravity as a swing operation carrying the authored grips, amplitude, window, draw, shapes and release for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function returns the literal swing declaration with the caller props unchanged without helper calls; pendulum timing, poses and release motion are compiler work.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.swing declares: It declares swinging the body about fixed grips under gravity as a swing operation carrying the authored grips, amplitude, window, draw, shapes and release for the Motion compiler. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
