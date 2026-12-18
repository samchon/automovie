# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.footwork

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares stepping onto authored footfalls with hip depths and weight shifts as a footwork operation carrying the path, sink, lift and support surface for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function directly returns the literal footwork declaration with the caller props and calls no helper; the compiler plans the footfalls and body shifts.
