# src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.respond

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template combinator. Appends either the still template, the look template synced to the speaker cue, or that look followed by a nod gesture to the listener's chain for the authored address and anchor.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanScene.respond calls sceneResponseStill or sceneResponseLook, AutoMovieMotionHumanEveryday.gesture and the chain play/sync builders, selecting intents from the response kind; the Motion compiler plans the reaction and timing.
