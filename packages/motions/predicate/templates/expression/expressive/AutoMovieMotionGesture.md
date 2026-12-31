# src/templates/expression/expressive/AutoMovieMotionGesture.ts#AutoMovieMotionGesture.gesture

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

For each stroke, placed ends are `AutoMovieMotionReach.bring`, the shape of the hand is `AutoMovieMotionPosture.show`, and a shake is `AutoMovieMotionPosture.layOver`. Aims are `AutoMovieMotionReach.look` over the whole gesture, and returns are `bring`.

`stroke0` counts from the begin and a later one from the moment at which the one before was left. All of these are authored durations. A stroke that does not last asks for its place at one moment.

An authored `overlap` is named once and given to every place and shape of that stroke as the overlap of its approach. The blend itself is left to the compiler. An approach that the author states for a place wins over it.

In `src/templates/expression/expressive/AutoMovieMotionGesture.test.ts`, "ends, joints and what points meet at each stroke, stay together and leave together" fails if a stroke does not count from the end of the one before. "a stroke of joints alone stops or passes with overlap %s" fails if the overlap does not reach the shapes. "a place can stop its hand while the other passes through the same stroke" fails if the approach of a place loses to that of the stroke.

- satisfied: true
