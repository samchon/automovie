# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lieDown

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares going from standing through floor postures to a lying or seated hold as a lieDown operation with authored opening instant and posture instants for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body emits the literal lieDown operation from props unchanged and calls no helper or posture solver; the compiler resolves each floor support and transition.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.lieDown declares: It declares going from standing through floor postures to a lying or seated hold as a lieDown operation with authored opening instant and posture instants for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("lieDown goes through floor postures to the floor and refuses a route ending on the way") verifies AutoMovieMotionHumanBase.lieDown through AutoMovieMotionCompiler.human: the sit-to-supine route lowers the hips to the floor and ends lying with deterministic continuous in-range motion, and a route ending in kneel is refused on the route axis.
