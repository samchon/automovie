# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.dwell

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the ranged phase-length declaration stored on a shared meeting for how long the hands stay together; the Motion compiler resolves the range and times the contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and simply returns the `dwell` field already present on the `shared` declaration, adding no computation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanMeeting.dwell: Motion primitive. It returns the ranged phase-length declaration stored on a shared meeting for how long the hands stay together; the Motion compiler resolves the range and times the contact. The public SDK test `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.test.ts` ("meeting dwell returns the shared contact dwell range") exercises `AutoMovieMotionHumanMeeting.dwell` directly and asserts that meeting dwell returns the shared contact dwell range.
