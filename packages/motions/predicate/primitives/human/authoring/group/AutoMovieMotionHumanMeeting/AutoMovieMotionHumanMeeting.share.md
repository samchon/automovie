# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.share

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a shared meeting's per-role meeting frame targets, width, dwell and optional amplitude; the Motion compiler finds the meeting place from both bodies and places each role's surface.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/internal/meeting-contacts/declareHumanMeetingShare.ts#declareHumanMeetingShare`, which reads the literal row of `HUMAN_MEETING_KINDS` and maps role names to meeting frame target records. It computes no point or timing.
