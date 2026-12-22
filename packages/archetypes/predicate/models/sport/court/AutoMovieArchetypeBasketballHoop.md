# src/models/sport/court/AutoMovieArchetypeBasketballHoop.ts#AutoMovieArchetypeBasketballHoop.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Backboard, bracket and ring are a box, a strut and a torus, with three hanging grips on the ring's front half and an opening for the ball. No net and no pole is declared. The compiler builds the ring's rods and fits the parts to their connections.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The ring's middle circle is the drawn inside radius plus half a rod, and its level is the drawn height less half a rod, both as nodes. The grips' turns are whole numbers of ring sectors.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A named case requires the ring's opening to face straight up and passes the shared checks of mass, inertia and surface. The goal test holds the hoop equal to the goal dispatcher's build and expects a refusal of each banded dimension at twice its maximum.
