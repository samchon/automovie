# src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.respond

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template combinator. Appends either the still template, the look template synced to the speaker cue, or that look followed by a nod gesture to the listener's chain for the authored address and anchor.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanScene.respond calls sceneResponseStill or sceneResponseLook, AutoMovieMotionHumanEveryday.gesture and the chain play/sync builders, selecting intents from the response kind; the Motion compiler plans the reaction and timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanScene.respond declares: Motion template combinator. Appends either the still template, the look template synced to the speaker cue, or that look followed by a nod gesture to the listener's chain for the authored address and anchor. The public SDK feature cases in packages/motions/src/executable/cases/feature/sceneFeatures.ts ("scene-respond-look", "scene-respond-still", "scene-clear-mug") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
