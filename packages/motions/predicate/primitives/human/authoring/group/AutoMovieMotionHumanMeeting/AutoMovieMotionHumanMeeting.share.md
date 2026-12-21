# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.share

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

All roles share a contact request. Each frame names a role, with width and dwell supplied separately.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanMeeting.share binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"share and dwell bring both roles' right palms together at an authored high-five frame on one agreed clock"` in `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.test.ts` imports `AutoMovieMotionHumanMeeting` from `@automovie/motions`, builds a `highFive` meeting with authored `width: 0.1`, `dwell: 0.15`, and world frame `HIGH_FIVE_FRAME`, and plays both roles (`initiator` and `responder`) on one `agreed` clock through `AutoMovieCompiler.motion.prepare`. It asserts both roles emit their frames, reach `contact` together on the shared clock, bring both right palms together at `contact`, and hold them through `dwell`; the test currently fails during `motion.phase` role resolution (`timing.roles.{initiator,responder}.action`: `"The role has no matching action."`). Other meeting kinds, height bands, left-hand contacts and prop targets are not exercised by this unit test.
