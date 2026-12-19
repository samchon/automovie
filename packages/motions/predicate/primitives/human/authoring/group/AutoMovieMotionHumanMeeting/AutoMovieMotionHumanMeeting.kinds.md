# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.kinds

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It exposes the declared meeting-kind catalogue of roles, contact surfaces, heights, timing and sources; the Motion compiler reads the selected kind when placing a shared meeting.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It clones the constant table `src/internal/meeting-contacts/HUMAN_MEETING_KINDS.ts#HUMAN_MEETING_KINDS`, whose entries are built by the data builders `src/internal/meeting-contacts/createHumanMeetingHand.ts#createHumanMeetingHand`, `createHumanMeetingContactDwell.ts#createHumanMeetingContactDwell` and `createHumanMeetingDwellRange.ts#createHumanMeetingDwellRange`. All values are literal authored data; nothing is computed.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanMeeting.kinds` keeps its promise: Motion primitive. It exposes the declared meeting-kind catalogue of roles, contact surfaces, heights, timing and sources; the Motion compiler reads the selected kind when placing a shared meeting. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
