# src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.ts#AutoMovieMotionHumanRepeat.length

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanOperationLength naming the repeat; the Motion compiler measures how long the repeated stroke takes at its pace or cycle seconds when it times the phase.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanRepeat.length returns { type: "operation", operation } for the given repeat; it measures no stroke and computes no seconds.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanRepeat.length makes a phase as long as a repeated stroke. The public SDK test packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.test.ts ("length declares a phase as long as the repeated stroke at its pace or cycle seconds") asserts the operation length of the same declaration and compiles a clock whose only phase is that length: two cycles of a 0.4 m stroke out and back at 0.8 m/s last 2 s, three 0.25 s cycles last 0.75 s, and the same two cycles at 1.6 m/s last 1 s.
