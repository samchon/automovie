# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.climb

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares climbing a ladder, branches, overhead holds or a vertical rope as a climb operation with authored route, climbing hands and window for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function directly returns the literal climb declaration with its props unchanged and calls no helper; the compiler resolves the alternating holds and transfers.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.climb declares: It declares climbing a ladder, branches, overhead holds or a vertical rope as a climb operation with authored route, climbing hands and window for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("climb crosses a level rope and measureClimb times the course") verifies AutoMovieMotionHumanBase.climb through AutoMovieMotionCompiler.human: the route compiles over a fixed level bar with both hand grips bearing, publishes its move events across the authored window, and repeats deterministically with continuous in-range posture.
