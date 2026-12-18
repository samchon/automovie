# src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.clearMug

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Composes AutoMovieMotionHumanHandling.pickUp, an optional AutoMovieMotionHumanGait.walk and AutoMovieMotionHumanHandling.putDownPlaying into the supplied chain for the authored mug handle, hand, walk, deposit and anchor.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanScene.clearMug selects the deposit params from receptacle versus world data and appends the three template intents to the chain; it computes no carry path, grip or placement, which the Motion compiler prepares.
