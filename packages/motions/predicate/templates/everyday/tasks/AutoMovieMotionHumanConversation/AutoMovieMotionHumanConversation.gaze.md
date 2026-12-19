# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.gaze

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the participant's gaze alternation for a partner and turns by composing AutoMovieMotionHumanLook.glances with the authored look data; the Motion compiler evaluates the film-clock gaze.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanConversation.gaze forwards to the AutoMovieMotionHumanLook glance declaration builder, which supplies cited dwell and aside data; it computes no eye, head or trunk pose.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanConversation.gaze declares: Returns the participant's gaze alternation for a partner and turns by composing AutoMovieMotionHumanLook.glances with the authored look data; the Motion compiler evaluates the film-clock gaze. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
