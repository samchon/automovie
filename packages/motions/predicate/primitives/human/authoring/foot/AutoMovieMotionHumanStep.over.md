# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.over

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a stride stepping over a low obstacle, lead foot first, as a stepOver operation with the authored obstacle, four swing instants, lead foot and landing surface for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It wraps the caller's props in the literal stepOver declaration without calling helpers or reading body geometry; the compiler plans the clearance and footfalls.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanStep.over declares: It declares a stride stepping over a low obstacle, lead foot first, as a stepOver operation with the authored obstacle, four swing instants, lead foot and landing surface for the Motion compiler. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
