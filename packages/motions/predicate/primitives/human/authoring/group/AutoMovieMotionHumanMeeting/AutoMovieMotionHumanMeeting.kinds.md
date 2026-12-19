# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.kinds

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It exposes the declared meeting-kind catalogue of roles, contact surfaces, heights, timing and sources; the Motion compiler reads the selected kind when placing a shared meeting.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It clones the constant table `src/internal/meeting-contacts/HUMAN_MEETING_KINDS.ts#HUMAN_MEETING_KINDS`, whose entries are built by the data builders `src/internal/meeting-contacts/createHumanMeetingHand.ts#createHumanMeetingHand`, `createHumanMeetingContactDwell.ts#createHumanMeetingContactDwell` and `createHumanMeetingDwellRange.ts#createHumanMeetingDwellRange`. All values are literal authored data; nothing is computed.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanMeeting.kinds lists the kinds of contact made together, with each kind's roles, timing and source. The public SDK test "kinds lists each kind's roles, timing and source as a copy the caller cannot change", in `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.test.ts`, requires two things. Every kind names a source and at least two roles. Changing a returned kind's width leaves the next call's value unchanged. It passes at HEAD.

The played `share` test reads the `handshake` and `highFive` roles and dwell ranges, as the `share` and `dwell` evidence states. No test checks the table's values against their cited sources.
