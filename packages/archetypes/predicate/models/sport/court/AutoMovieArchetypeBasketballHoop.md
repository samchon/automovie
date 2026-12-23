# src/models/sport/court/AutoMovieArchetypeBasketballHoop.ts#AutoMovieArchetypeBasketballHoop.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Backboard, bracket and ring are a box, a strut and a torus with an opening for the ball. In `field-and-court/declareBasketballHoop.ts` a hand can take the ring only at three bars, because the compiler has no contact along a circle; one on the whole ring replaces them. The net is a round of flat panels that are drawn and hinder nothing; the compiler's cloth on a ring replaces them. A pole with its arm is declared when the author asks for one, and stays apart from the board.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The ring's middle circle is the drawn inside radius plus half a rod, and its level is the drawn height less half a rod, both evaluated by the compiler. The two side holds lie at the author's angle from the front. The rules fix the board, the ring's height and its offset, and an own hoop states them all. The board's drop, the net and the pole are inputs; a panel's width is the ring's chord for the stated number of loops.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A named case requires the ring's opening to face straight up and passes the shared checks of mass, inertia and surface. The goal test holds the hoop equal to the goal dispatcher's build and expects a refusal of each banded dimension at twice its maximum. A yard hoop at its author's sizes stands on its pole over a narrowing net, a bare ring is built and a pole inside the board is refused. Two more cases read the side holds at other angles from the front. These tests have not run since the source changed.

- satisfied: false
