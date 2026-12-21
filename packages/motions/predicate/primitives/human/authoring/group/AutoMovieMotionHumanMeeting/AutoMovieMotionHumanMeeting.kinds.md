# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.kinds

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The authored contact table is copied. It supplies its own timing evidence.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanMeeting.kinds binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"kinds returns an isolated clone of the supplied contact table"` in `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.test.ts` imports `AutoMovieMotionHumanMeeting` from `@automovie/motions`, passes an authored contact table covering all ten meeting kinds, verifies `kinds(entries)` deep-equals the input as a distinct object, and confirms mutating the returned `highFive.timing.width` leaves the caller's table unchanged.
