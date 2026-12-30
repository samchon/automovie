# src/templates/expression/expressive/AutoMovieMotionGesture.ts#AutoMovieMotionGesture.gesture

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`sharedNumber` names `@Gesture/overlap` by stroke index. The places and shape could otherwise receive different draws. A place’s own overlap still wins, and equal declarations on other strokes retain separate addresses. Compare the hand relative to the mark within 0.5% of arm span and constrained turns within 0.5°. `AutoMovieMotionGesture.test.ts` still needs that comparison through the moving join and cut.

`shown` shares the stroke arrival across `Reach.bring` and `Posture.show`. A place’s own approach overrides the stroke overlap for that place. An empty shape emits no posture. Each `Posture.layOver` runs from the stroke to its `left` cue. The first stroke anchors the stance and `returned` bounds the recovery by all arrivals. A cut between strokes must stop the additions without moving the planned cues. The combined moving joins remain unverified.

Composes strokes in turn on `stroke` and `left` moments, each with its places, shape and shakes, with aims held to the last `left` and the return after it. Places, shapes, shakes, times and aims are authored, and a `lasts` of 0 only states a passing stroke.

`AutoMovieMotionGesture.test.ts` plays places, shapes, shakes, aims, returns, a stroke of joints alone and a `stance` with compiled `bearings`. `AutoMovieMotionExpressive.manner.test.ts` varies stroke and return times through `checkVaried` (both seeds, fresh replay, two table rows) and checks each place.

Earlier CI passed all 11 cases in the two cited Motions test files. Those results predate the current test changes.

In an earlier run, eight gesture cases passed in the two cited files. They check balance, posed joints and a passing stroke that carries its lift through 0.8 s and its tip through 0.5 s. An override stops the other tip. Reversals and holds stop. Motions still needs a passing full run.

The varied reach case in `AutoMovieMotionExpressive.manner.test.ts` now orders `stroke0`, `left0`, `stroke1` and `end` while comparing the moving tip and rates. The earlier eight passes predate this check of the zero-hold second stroke.

In `AutoMovieMotionExpressive.manner.test.ts`, the interruption falls between `left0` and `stroke1`, on the way from one stroke to the next. The second gesture must still reach both marks and return.

- satisfied: false
