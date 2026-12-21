# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.over

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a stride stepping over a low obstacle, lead foot first, as a stepOver operation with the authored obstacle, four swing instants, lead foot and landing surface for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It wraps the caller's props in the literal stepOver declaration without calling helpers or reading body geometry; the compiler plans the clearance and footfalls.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"over and measureOver cross a kerb and land both feet beyond it"` in `packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.test.ts` plays `AutoMovieMotionHumanStep.over` through `AutoMovieCompiler.motion.prepare`. The test currently fails with `motion.stepOver` `kind: "parameter"` (`"The fixed obstacle does not define a straight crossing."`).
