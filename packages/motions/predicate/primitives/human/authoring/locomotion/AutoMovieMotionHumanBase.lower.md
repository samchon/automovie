# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lower

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares lowering from standing so a palm reaches a low point and returning upright as a lower operation with authored instants, goal, hand, strategy and thigh brace for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It wraps the supplied props in the literal lower declaration and calls no private solver; the compiler computes the lowering path and any thigh brace contact.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.lower declares: It declares lowering from standing so a palm reaches a low point and returning upright as a lower operation with authored instants, goal, hand, strategy and thigh brace for the Motion compiler. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
