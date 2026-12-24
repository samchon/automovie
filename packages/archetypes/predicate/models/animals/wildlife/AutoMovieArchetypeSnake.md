# src/models/animals/wildlife/AutoMovieArchetypeSnake.ts#AutoMovieArchetypeSnake.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A round head and a line of links are declared with a hinge between each two links. The author states the mass and the radius at each joint, and the number of radii decides the number of links. A length that is left out is drawn from the corn snake's band; an author's own snake leaves the band by `sizes: "specimen"`.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

A link is an equal share of the length, as an expression, and its radius is the mean of the two radii the author gave at its ends. The balls that close the joints weigh nothing, so the compiler spreads the stated mass over the links. The hinge range and the colour are parameters of `build`; the range is an author's choice, for no measured one was found.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The wildlife cases stand all eleven hinges a twelfth of the length apart on the axis, turn the body behind a bent neck by the hinge's own angle and place the last hinge of an author's snake of 24 links. `animalAndAircraftModels.test.ts` admits 90 degrees each way and reports 91. The new case has not run. Repair: run it in CI.

- satisfied: false
