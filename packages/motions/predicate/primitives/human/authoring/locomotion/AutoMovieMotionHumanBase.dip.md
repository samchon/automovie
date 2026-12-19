# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.dip

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a hip dip over planted feet without a step as footwork with an empty step list and one authored sink depth key, leaving the lowering pose to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body builds the literal footwork operation with the authored start, end, deepest instant and depth and performs no hip height or balance computation; the compiler resolves the dip.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.dip declares: It declares a hip dip over planted feet without a step as footwork with an empty step list and one authored sink depth key, leaving the lowering pose to the Motion compiler. The public SDK tests packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("dip lowers and returns the hips over the planted feet without a step" and "dip refuses a negative depth") exercise AutoMovieMotionHumanBase.dip through AutoMovieMotionCompiler.human: the hips lower at the deepest instant, a negative depth is refused on the sink axis, and the lowering test expects the hips to return to the entry height without a step and repeat deterministically; the compiler currently ends the dip at -0.125 m against the -0.005 m entry height.
