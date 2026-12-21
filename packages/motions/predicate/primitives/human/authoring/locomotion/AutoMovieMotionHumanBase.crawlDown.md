# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.crawlDown

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares lowering from standing onto hands and knees or the front as a crawlDown operation with authored instants and reached posture for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body emits the literal crawlDown declaration with props unchanged and calls no helper or lowering calculation; the compiler resolves the descent supports.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"movement, apparatus, climbing, rolling and swimming base builders declare valid operations"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` calls `AutoMovieMotionHumanBase.crawlDown`, checks the emitted declaration, and admits it through `AutoMovieCompiler.motion.program`.
