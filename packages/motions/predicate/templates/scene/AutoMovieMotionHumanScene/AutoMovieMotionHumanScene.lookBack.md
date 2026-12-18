# src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.lookBack

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template combinator. Appends the chosen travel glance or step-turn look to the performer's chain through src/internal/scene/sceneLookBack.ts#sceneLookBack for the authored look and optional trigger.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanScene.lookBack calls sceneLookBack, which appends look and travel intents with the authored target, stimulus and hold; it computes no head turn or step, leaving the film to the Motion compiler.
