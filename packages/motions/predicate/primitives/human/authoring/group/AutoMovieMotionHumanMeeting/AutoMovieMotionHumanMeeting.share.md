# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.share

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a shared meeting's per-role meeting frame targets, width, dwell and optional amplitude; the Motion compiler finds the meeting place from both bodies and places each role's surface.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `src/internal/meeting-contacts/declareHumanMeetingShare.ts#declareHumanMeetingShare`, which reads the literal row of `HUMAN_MEETING_KINDS` and maps role names to meeting frame target records. It computes no point or timing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanMeeting.share` keeps its promise: Motion primitive. It declares a shared meeting's per-role meeting frame targets, width, dwell and optional amplitude; the Motion compiler finds the meeting place from both bodies and places each role's surface. The SDK cases in `packages/motions/src/executable/cases/feature/grapplingFeatures.ts` (grappling-headlock-from-behind, grappling-restrain, grappling-*) exercise this declaration through the compiled template paths that use it, including the shared motion bounds of joint limits, clearance, continuity and determinism.
