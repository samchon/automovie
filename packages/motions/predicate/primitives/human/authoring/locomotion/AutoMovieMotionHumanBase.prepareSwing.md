# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareSwing

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns a swing there and back on a clock of two half periods by declaring the swing operation from start to end and there and back phases measured by measureSwing for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body only builds the swing operation through the local swing constructor and references it twice in literal fixed phase lengths via measureSwing; no period, amplitude trajectory or pose is calculated here, and the compiler computes the swing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"movement, apparatus, climbing, rolling and swimming base builders declare valid operations"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` calls `AutoMovieMotionHumanBase.prepareSwing`, checks the emitted declaration, and admits it through `AutoMovieCompiler.motion.program`.
