# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lieOn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares lying on a raised prop from its edge or sitting up there as a lieOn operation carrying the authored prop, surface, edge, position, direction and instants for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It wraps the caller's props in the literal lieOn declaration and invokes no helper; support placement and posture change are compiler work.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"movement, apparatus, climbing, rolling and swimming base builders declare valid operations"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` calls `AutoMovieMotionHumanBase.lieOn`, checks the emitted declaration, and admits it through `AutoMovieCompiler.motion.program`.
