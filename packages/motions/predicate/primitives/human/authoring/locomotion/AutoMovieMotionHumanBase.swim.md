# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.swim

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares swimming a stroke along a path or in place as a swim operation carrying the authored stroke, path or cycles, water height and window for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function emits the literal swim declaration from props unchanged without helper calls; stroke motion, buoyancy and cycle timing are resolved by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"movement, apparatus, climbing, rolling and swimming base builders declare valid operations"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` calls `AutoMovieMotionHumanBase.swim`, checks the emitted declaration, and admits it through `AutoMovieCompiler.motion.program`.
