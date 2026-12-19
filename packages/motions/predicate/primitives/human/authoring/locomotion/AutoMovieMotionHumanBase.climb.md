# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.climb

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares climbing a ladder, branches, overhead holds or a vertical rope as a climb operation with authored route, climbing hands and window for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function directly returns the literal climb declaration with its props unchanged and calls no helper; the compiler resolves the alternating holds and transfers.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.climb declares: It declares climbing a ladder, branches, overhead holds or a vertical rope as a climb operation with authored route, climbing hands and window for the Motion compiler. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
