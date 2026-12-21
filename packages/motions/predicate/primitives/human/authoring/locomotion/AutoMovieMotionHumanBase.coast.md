# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.coast

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares drifting weightlessly between optional push-off and catch instants as a coast operation with authored push, catch and spin options for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body emits the literal coast declaration from props unchanged and invokes no helper or physics calculation; the compiler owns drift motion and transitions.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"movement, apparatus, climbing, rolling and swimming base builders declare valid operations"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` calls `AutoMovieMotionHumanBase.coast`, checks the emitted declaration, and admits it through `AutoMovieCompiler.motion.program`.
