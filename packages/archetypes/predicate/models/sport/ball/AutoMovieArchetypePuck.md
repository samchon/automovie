# src/models/sport/ball/AutoMovieArchetypePuck.ts#AutoMovieArchetypePuck.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The puck is one declared cylinder seated on the ice by a connection, with a grip across its thickness, a top contact and a striking rim. The compiler draws the sizes from the ball family's puck option, turns the cylinder into a surface and spreads the stated mass over it.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its radius is the half of the drawn diameter, written as a node over the drawn value. The sliding resistance of 0.05 is a stated figure for a puck on ice, passed as data.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A named case requires 76 mm across, 25 mm thick, flat contact with the ice and a rim contact at the edge, half the thickness up. The ball test also compares the puck with the dispatcher's own build of it for the same seed.
