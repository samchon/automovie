# src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.ts#AutoMovieMotionHumanRepeat.of

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanPartOf declaration { type: "of", props } of a repeated stroke; the Motion compiler's repeat operation places the cycles, their events and the return to the start when AutoMovieMotionCompiler.human compiles the action.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanRepeat.of wraps the stroke, count, pace and instants under the of tag; it times no cycle and writes no joint.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanRepeat.of repeats a stroke over a window. The public SDK test packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.test.ts ("of declares a repeated joint swing that compiles to numbered decisive events, returns to its start and replays the same") compiles two half-second cycles of a +12 degree neck swing as the base and asserts the events turn1 and turn2 fall inside the first and second cycle, the neck flexes past its start at turn1 and is back at its start angles at 1 s, a second compile reads the same posture at turn1, and the small female body gets the same events at the same instants. The test "of is refused through the compiler for a window that ends before it starts" asserts a window from end to start is a parameter finding whose path ends in end.
