# src/models/sport/equipment/AutoMovieArchetypeSphericalBall.ts#AutoMovieArchetypeSphericalBall.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

One sphere stands for the ball, hollow for the kinds played with air or a thin shell and solid for the rest. Seams, panels and dimples are not modelled, and squash on impact belongs to the contact data, not to the shape.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Diameter and mass are read from the kind's rule or the author. Restitution and rolling friction are written as contact data, and the author may replace either one; the bounce itself is simulated by the compiler.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Unit tests rest the ball with its top one diameter up, drop it to a rebound inside its rule's range and carry an author's own contact figures. A basketball without mass is refused.
