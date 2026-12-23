# src/models/sport/equipment/AutoMovieArchetypeSphericalBall.ts#AutoMovieArchetypeSphericalBall.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

One sphere stands for the ball, a thin shell for the inflated, celluloid, tennis and padel balls and solid for the rest. `SPHERICAL_BALL_HOLLOW.ts` lists them by hand because a sphere cannot state its wall, and so the squash ball, whose wall is thick, turns as a solid one; a stated wall thickness repairs both. Seams, panels and dimples are not modelled, and squash on impact belongs to the contact data, not to the shape.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Diameter and mass are read from the kind's rule or the author. Restitution and rolling friction are written as contact data, and the author may replace either one; the bounce itself is simulated by the compiler.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Unit tests rest the ball with its top one diameter up, drop it to a rebound inside its rule's range and carry an author's own contact figures. A basketball without mass is refused.

- satisfied: true
