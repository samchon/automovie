# src/templates/interaction/handling/AutoMovieMotionToolUse.ts#AutoMovieMotionToolUse.useTool

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The tool comes to its work by `AutoMovieMotionReach.bring`, works by `AutoMovieMotionReach.repeat`, and goes back by `bring`.

The stroke is authored with its places, touches, period and number of passes, and is passed on whole. It starts when the tool is ready, and the return when the last pass ends.

A hammer, a saw and a brush differ in this input alone, and the source has no branch for a kind of tool. Bearings and balance last for the whole act.

In `src/templates/interaction/handling/AutoMovieMotionToolUse.test.ts`, "%d strokes are alike, and the tool goes back behind the last one" fails if a pass differs or the return does not count from `done`. "each stroke touches the work, and the act ends with the last one when the tool does not go back, bearing %s" fails if a touch of a pass is lost or an absent return adds time. "a stroke is called off on the way down, bar length %s, sets %s" fails if the cut does not reach the repeated stroke.

- satisfied: true
