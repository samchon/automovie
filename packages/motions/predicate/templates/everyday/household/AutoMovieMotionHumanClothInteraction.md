# src/templates/everyday/household/AutoMovieMotionHumanClothInteraction.ts#AutoMovieMotionHumanClothInteraction.pullBlanketOver

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Two grips on particles of the cloth, one for each hand, take the edge, draw it and let go. A look at the partner's face is a part of its own. The solver of the cloth moves the blanket.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The particles, the places of both hands, the tuck and all seconds are parameters. Without a tuck the edge stays where it was drawn, and without a partner nobody is watched. The look turns the head, which is stated in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `bed-pull-blanket-self` and `bed-pull-blanket-cover` ask only for `gripped` before `drawn`. Whether the blanket lies over the body afterwards, whether the tuck holds and where the eyes look are not asked.
