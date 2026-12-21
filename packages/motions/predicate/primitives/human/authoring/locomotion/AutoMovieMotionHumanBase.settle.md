# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.settle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares settling from the entry posture into a posture expressed in a live frame as a settle operation carrying the authored target posture, live frame, via points and window for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It wraps the supplied props in the literal settle declaration and invokes no helper or frame calculation; the compiler evaluates the live frame and settles the pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"movement, apparatus, climbing, rolling and swimming base builders declare valid operations"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` calls `AutoMovieMotionHumanBase.settle`, checks the emitted declaration, and admits it through `AutoMovieCompiler.motion.program`.
