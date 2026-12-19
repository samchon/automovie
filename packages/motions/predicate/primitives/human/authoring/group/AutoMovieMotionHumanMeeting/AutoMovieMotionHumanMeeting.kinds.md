# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.kinds

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It exposes the declared meeting-kind catalogue of roles, contact surfaces, heights, timing and sources; the Motion compiler reads the selected kind when placing a shared meeting.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It clones the constant table `src/internal/meeting-contacts/HUMAN_MEETING_KINDS.ts#HUMAN_MEETING_KINDS`, whose entries are built by the data builders `src/internal/meeting-contacts/createHumanMeetingHand.ts#createHumanMeetingHand`, `createHumanMeetingContactDwell.ts#createHumanMeetingContactDwell` and `createHumanMeetingDwellRange.ts#createHumanMeetingDwellRange`. All values are literal authored data; nothing is computed.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanMeeting.kinds returns the meeting contact kinds with their roles, timing and source metadata. The public SDK tests 'returns isolated copies of every meeting kind with its roles, timing and source' and 'meeting kinds returns an independent copy of every contact kind' in packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.test.ts verify all kinds, role names and that mutating one returned kind leaves the next copy unchanged.
