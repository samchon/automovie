# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.fly

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares carrying the body through the air along a route as a fly operation with the authored world route, window and landing for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It emits the literal fly operation from props unchanged without helper calls or trajectory arithmetic; the compiler plans the airborne path.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"movement, apparatus, climbing, rolling and swimming base builders declare valid operations"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` calls `AutoMovieMotionHumanBase.fly`, checks the emitted declaration, and admits it through `AutoMovieCompiler.motion.program`.
