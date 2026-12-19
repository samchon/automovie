# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.swim

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares swimming a stroke along a path or in place as a swim operation carrying the authored stroke, path or cycles, water height and window for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function emits the literal swim declaration from props unchanged without helper calls; stroke motion, buoyancy and cycle timing are resolved by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.swim declares: It declares swimming a stroke along a path or in place as a swim operation carrying the authored stroke, path or cycles, water height and window for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("swim and measureSwim keep the immersed base and time whole strokes") verifies AutoMovieMotionHumanBase.swim through AutoMovieMotionCompiler.human: the stroke and cycles on a declared water surface compile to an immersed end publishing stroke1 and stroke2 with deterministic continuous in-range posture, while zero cycles is refused on the cycles axis.
