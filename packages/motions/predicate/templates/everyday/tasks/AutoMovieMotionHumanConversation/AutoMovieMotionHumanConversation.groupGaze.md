# src/templates/everyday/tasks/AutoMovieMotionHumanConversation.ts#AutoMovieMotionHumanConversation.groupGaze

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the group-conversation gaze alternation by composing AutoMovieMotionHumanLook.groupGlances with the authored subject and turns and their addressees for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanConversation.groupGaze calls AutoMovieMotionHumanLook.groupGlances, which emits the gaze span declarations from cited speaker/listener dwells; no gaze angle is calculated in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanConversation.groupGaze` directs a participant to look at the addressee while speaking and at the current speaker while listening across a group turn sequence; its test `groupGaze follows the speaker to the addressee and everyone else to the speaker` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanConversation.test.ts` verifies span bounds and anchor, speaker targets b/c/b, listener c targeting a/a/b, longer listening dwell, addressee option redirect, and deterministic replay.
