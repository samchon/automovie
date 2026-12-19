# src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.length

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanOperationLength naming the trace operation; the Motion compiler measures how long the trace takes at its pace when it times the phase.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanTrace.length returns { type: "operation", operation } for the given trace; it measures no path and computes no seconds.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanTrace.length makes a phase as long as its trace takes. The public SDK test packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.test.ts ("tool and length declare a held tool's tip drawing the polyline from the stroke's start in the seconds its pace takes") asserts length returns the operation length of the same declaration and that the compiled stroke phase lasts at least 45 mm over 60 mm/s; the test "length gives a longer path a longer phase at the same pace" compiles a clock whose only phase is length(along(...)) and asserts a polyline extended by 30 mm ends later than the original.
