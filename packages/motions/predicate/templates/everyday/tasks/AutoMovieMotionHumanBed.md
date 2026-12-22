# src/templates/everyday/tasks/AutoMovieMotionHumanBed.ts#AutoMovieMotionHumanBed.wakeAndRise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Three plays for one chain: `Floor.lieOnSurface` with its rise, a pause on the edge with a face and an optional grip on a particle of the blanket, and `SeatedTransitions.rise`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The transfer, the pause, the sweep of the blanket and the rise are parameters. The face of each manner of waking stands in the exported `WAKE_MANNERS`. The pause beside each face there is a value for the author to pass, and the template does not read it.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `bed-wake-and-rise` asks for the seat on the edge, the pause and the stand in that order. It has no blanket and does not ask for the face. A case with a blanket has to ask for the cloth in the hand from `gripped` to `swept`.
