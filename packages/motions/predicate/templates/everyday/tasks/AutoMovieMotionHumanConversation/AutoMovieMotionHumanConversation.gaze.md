# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.gaze

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the participant's gaze alternation for a partner and turns by composing AutoMovieMotionHumanLook.glances with the authored look data; the Motion compiler evaluates the film-clock gaze.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanConversation.gaze forwards to the AutoMovieMotionHumanLook glance declaration builder, which supplies cited dwell and aside data; it computes no eye, head or trunk pose.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK test `gaze targets the partner on every turn and treats the subject as speaker or listener` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanConversation.test.ts` drives `AutoMovieMotionHumanConversation.gaze` with turns carrying a gap and anchor, checking preserved turn bounds and anchors, speaker-to-partner and listener-to-speaker face targets, the longer listener dwell, subject and partner options changing targets and dwells, and identical replay.
