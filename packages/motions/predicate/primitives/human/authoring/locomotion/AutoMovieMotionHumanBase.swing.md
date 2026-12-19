# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.swing

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares swinging the body about fixed grips under gravity as a swing operation carrying the authored grips, amplitude, window, draw, shapes and release for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function returns the literal swing declaration with the caller props unchanged without helper calls; pendulum timing, poses and release motion are compiler work.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.swing declares: It declares swinging the body about fixed grips under gravity as a swing operation carrying the authored grips, amplitude, window, draw, shapes and release for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("swing swings from its grips, and measureSwing's span sizes a half period") verifies AutoMovieMotionHumanBase.swing through AutoMovieMotionCompiler.human: the pendulum swing keeps its hanging end, publishes bottom1 and swings with deterministic continuous in-range posture, the release option ends airborne with its release event, and the giant amplitude is refused on the amplitude axis.
