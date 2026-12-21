# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.dwell

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Use the declared contact seconds or sourced range as the phase length.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanMeeting.dwell binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"share and dwell bring both roles' right palms together at an authored high-five frame on one agreed clock"` in `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.test.ts` imports `AutoMovieMotionHumanMeeting` from `@automovie/motions`, asserts `dwell(shared)` returns the authored `0.15` seconds, and binds it as the `contact` phase length of the played `highFive` on one `agreed` clock through `AutoMovieCompiler.motion.prepare`. The playback assertion currently fails during `motion.phase` role resolution (`timing.roles.{initiator,responder}.action`: `"The role has no matching action."`). Ranged or proficiency-scaled dwells are not exercised by this unit test.
