# src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.ts#AutoMovieMotionHumanRepeat.length

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the operation length declaration { type: "operation", operation } or reads its seconds through src/internal/motion-compiler/timing/timeHumanStrokes.ts#timeHumanStrokes for the authored stroke, count and pace.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanRepeat.length uses the Motion compiler's timeHumanStrokes service to return seconds when given a context, or emits the literal operation length reference otherwise; it performs no stroke timing arithmetic itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanRepeat.length declares an operation length or reads a repeated stroke's seconds from pace, cycle seconds or stroke geometry. The public SDK test 'declares and reads a repeated stroke's length by pace or cycle seconds, refusing an impossible count or speed' in packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.test.ts verifies paced and timed lengths, operation reads, and refusals at the count and speed paths.
