# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lower

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares lowering from standing so a palm reaches a low point and returning upright as a lower operation with authored instants, goal, hand, strategy and thigh brace for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It wraps the supplied props in the literal lower declaration and calls no private solver; the compiler computes the lowering path and any thigh brace contact.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.lower declares: It declares lowering from standing so a palm reaches a low point and returning upright as a lower operation with authored instants, goal, hand, strategy and thigh brace for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("lower reaches a low point from standing and returns upright") exercises AutoMovieMotionHumanBase.lower through AutoMovieMotionCompiler.human from standing with its authored descent instants and low goal, expecting a compiled standing end after the return; the compiler currently refuses the operand because it has no service for lower yet.
