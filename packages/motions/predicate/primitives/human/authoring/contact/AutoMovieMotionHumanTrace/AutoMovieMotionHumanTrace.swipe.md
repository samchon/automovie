# src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.swipe

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the traceSwipe declaration of an index-pad stroke over a named screen; the Motion compiler's traceSwipe operation places the pad and its contact when AutoMovieMotionCompiler.human compiles the action.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanTrace.swipe wraps the caller's props as { type: "traceSwipe", props }; it reads no screen and places no pad.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanTrace.swipe slides the index pad across a screen between two shares of its width. The public SDK test packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.test.ts ("swipe declares an index-pad stroke whose compiled pad crosses the screen between its two shares with one bearing contact") compiles a swipe from 0.04/0.18 to -0.04/0.18 on a tablet turned 30 degrees and asserts one right-hand bear contact on the indexPadRight region against the tablet spanning the swipe to release instants, and that the shown index pad sits 40 mm right of the screen centre at the opening and 40 mm left at the closing, within the film site tolerance.
