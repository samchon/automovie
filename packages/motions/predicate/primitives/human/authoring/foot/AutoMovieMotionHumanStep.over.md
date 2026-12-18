# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.over

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a stride stepping over a low obstacle, lead foot first, as a stepOver operation with the authored obstacle, four swing instants, lead foot and landing surface for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It wraps the caller's props in the literal stepOver declaration without calling helpers or reading body geometry; the compiler plans the clearance and footfalls.
