# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.dip

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a hip dip over planted feet without a step as footwork with an empty step list and one authored sink depth key, leaving the lowering pose to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body builds the literal footwork operation with the authored start, end, deepest instant and depth and performs no hip height or balance computation; the compiler resolves the dip.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.dip declares: It declares a hip dip over planted feet without a step as footwork with an empty step list and one authored sink depth key, leaving the lowering pose to the Motion compiler. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
