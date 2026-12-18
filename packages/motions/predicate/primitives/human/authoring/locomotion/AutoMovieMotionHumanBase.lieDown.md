# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lieDown

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares going from standing through floor postures to a lying or seated hold as a lieDown operation with authored opening instant and posture instants for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body emits the literal lieDown operation from props unchanged and calls no helper or posture solver; the compiler resolves each floor support and transition.
