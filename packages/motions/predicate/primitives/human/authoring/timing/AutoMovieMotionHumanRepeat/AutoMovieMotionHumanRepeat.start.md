# src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.ts#AutoMovieMotionHumanRepeat.start

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Reads the stroke's first point or frame through src/internal/motion-compiler/timing/readRepeatStart.ts#readRepeatStart for the authored repeated stroke; the Motion compiler supplies the frame or the parameter refusal.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanRepeat.start delegates directly to the compiler's readRepeatStart service and performs no stroke-goal inspection or point extraction itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanRepeat.start reads the first point or frame where a repeated stroke begins. The public SDK test 'reports where each repeated stroke starts and refuses a stroke that starts where the hand already is' in packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.test.ts verifies start readings for between, slide, pivot and trace strokes and the refusal when a stroke starts at the hand's existing place.
