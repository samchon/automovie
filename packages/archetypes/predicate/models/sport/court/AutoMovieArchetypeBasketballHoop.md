# src/models/sport/court/AutoMovieArchetypeBasketballHoop.ts#AutoMovieArchetypeBasketballHoop.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Backboard, bracket and ring are a box, a strut and a torus with an opening for the ball. In `field-and-court/declareBasketballHoop.ts` a hand can take the ring only at three bars, because the compiler has no contact along a circle; one on the whole ring replaces them. No net and no pole is declared, so the ball falls through unhindered and the board stands on nothing.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The ring's middle circle is the drawn inside radius plus half a rod, and its level is the drawn height less half a rod, both evaluated by the compiler. The two side holds lie at the author's angle from the front. The board's sizes, the ring's height and its offset hold one value each in `sport-implements/GOAL_BANDS.ts`, and the board's drop below the ring is a constant. The author's own sizes open the bands and an input replaces the constant.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A named case requires the ring's opening to face straight up and passes the shared checks of mass, inertia and surface. The goal test holds the hoop equal to the goal dispatcher's build and expects a refusal of each banded dimension at twice its maximum. Two more cases read the side holds at other angles from the front. These tests have not run since the source changed.

- satisfied: false
