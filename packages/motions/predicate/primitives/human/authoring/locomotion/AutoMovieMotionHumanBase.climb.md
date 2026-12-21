# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.climb

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares climbing a ladder, branches, overhead holds or a vertical rope as a climb operation with authored route, climbing hands and window for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function directly returns the literal climb declaration with its props unchanged and calls no helper; the compiler resolves the alternating holds and transfers.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"movement, apparatus, climbing, rolling and swimming base builders declare valid operations"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` exercises `AutoMovieMotionHumanBase.climb` via `prepareRopeTraverse` and admits it through `AutoMovieCompiler.motion.program`. Played ladder and rope climbing are exercised in `climbFeatures.ts` and `apparatusFeatures.ts`.
