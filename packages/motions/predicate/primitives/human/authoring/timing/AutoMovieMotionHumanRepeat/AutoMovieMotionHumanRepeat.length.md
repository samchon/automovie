# src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.ts#AutoMovieMotionHumanRepeat.length

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the operation length declaration { type: "operation", operation } or reads its seconds through src/internal/motion-compiler/timing/timeHumanStrokes.ts#timeHumanStrokes for the authored stroke, count and pace.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanRepeat.length uses the Motion compiler's timeHumanStrokes service to return seconds when given a context, or emits the literal operation length reference otherwise; it performs no stroke timing arithmetic itself.
