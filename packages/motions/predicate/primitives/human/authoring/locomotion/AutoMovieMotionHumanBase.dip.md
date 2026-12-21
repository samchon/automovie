# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.dip

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a hip dip over planted feet without a step as footwork with an empty step list and one authored sink depth key, leaving the lowering pose to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body builds the literal footwork operation with the authored start, end, deepest instant and depth and performs no hip height or balance computation; the compiler resolves the dip.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"dip lowers the hips over planted feet and returns deterministically"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` plays `AutoMovieMotionHumanBase.dip` through `AutoMovieCompiler.motion.prepare`, verifying hip lowering over planted feet and deterministic return.
