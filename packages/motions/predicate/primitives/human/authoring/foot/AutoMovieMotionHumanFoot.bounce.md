# src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.bounce

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a seated foot bouncing its heel about its planted ball as a footBounce operation with the authored window, rate or count and lift or angle, leaving the motion to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function wraps the supplied props directly in the literal footBounce record and calls no helper; no heel height or rotation is computed here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanFoot.bounce declares: It declares a seated foot bouncing its heel about its planted ball as a footBounce operation with the authored window, rate or count and lift or angle, leaving the motion to the Motion compiler. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
