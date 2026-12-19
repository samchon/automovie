# src/templates/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.lookBack

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template combinator. Appends the chosen travel glance or step-turn look to the performer's chain through src/internal/scene/sceneLookBack.ts#sceneLookBack for the authored look and optional trigger.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanScene.lookBack calls sceneLookBack, which appends look and travel intents with the authored target, stimulus and hold; it computes no head turn or step, leaving the film to the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanScene.lookBack declares: Motion template combinator. Appends the chosen travel glance or step-turn look to the performer's chain through src/internal/scene/sceneLookBack.ts#sceneLookBack for the authored look and optional trigger. The public SDK feature cases in packages/motions/src/executable/cases/feature/sceneFeatures.ts ("scene-respond-look", "scene-respond-still", "scene-clear-mug") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
