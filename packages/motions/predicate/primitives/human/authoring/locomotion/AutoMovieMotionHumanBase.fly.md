# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.fly

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares carrying the body through the air along a route as a fly operation with the authored world route, window and landing for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It emits the literal fly operation from props unchanged without helper calls or trajectory arithmetic; the compiler plans the airborne path.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.fly declares: It declares carrying the body through the air along a route as a fly operation with the authored world route, window and landing for the Motion compiler. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
