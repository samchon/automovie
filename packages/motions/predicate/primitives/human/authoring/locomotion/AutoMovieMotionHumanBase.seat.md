# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.seat

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a base that stays seated as entered, returning an entered part with a seated base requirement so the Motion compiler keeps the seat and planted feet.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function builds the literal seated requirement through the local entered declaration builder and performs no helper calculation or body query; the compiler resolves the held seat.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"seating, kneeling, rising, support and floor-transition builders declare valid operations"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` calls `AutoMovieMotionHumanBase.seat`, checks the emitted declaration, and admits it through `AutoMovieCompiler.motion.program`.
