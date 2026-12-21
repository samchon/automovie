# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.wait

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Wait for a named partner action and event with an explicit delay or a compiler latency request.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanMeeting.wait binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"wait ends a phase after the partner's event by the authored delay and declares latency when omitted"` in `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.test.ts` imports `AutoMovieMotionHumanMeeting` from `@automovie/motions` and plays two performers through `AutoMovieCompiler.motion.prepare`. It verifies that `wait` with an explicit `delay` ends the phase exactly that many seconds after the partner's named event (`{ performer, action }`), and that omitting `delay` emits a latency wait declaration. Entity-event waits and cited reaction-range checks are not exercised by this unit test.
