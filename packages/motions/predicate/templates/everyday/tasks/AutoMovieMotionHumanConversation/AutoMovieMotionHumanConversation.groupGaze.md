# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.groupGaze

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the group-conversation gaze alternation by composing AutoMovieMotionHumanLook.groupGlances with the authored subject and turns and their addressees for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanConversation.groupGaze calls AutoMovieMotionHumanLook.groupGlances, which emits the gaze span declarations from cited speaker/listener dwells; no gaze angle is calculated in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanConversation.groupGaze declares: Returns the group-conversation gaze alternation by composing AutoMovieMotionHumanLook.groupGlances with the authored subject and turns and their addressees for the Motion compiler. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
