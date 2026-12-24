# src/models/gym/AutoMovieArchetypeStillRings.ts#AutoMovieArchetypeStillRings.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Each ring hangs with its strap and cable under the beam and swings to and fro, sideways and round itself about its own place there. Four cables hold the frame to the floor. Strap and cable cannot go slack: `src/internal/suspended-apparatus/declareStillRings.ts` names the engine's loose cord, which replaces them.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The hinges' height is the ring's inner height with the suspension added. A ring's radius is half its opening and half its bar, and it is turned so that a straight section lies level at the bottom. `src/internal/suspended-apparatus/STILL_RINGS_REFERENCE.ts` holds the frame's sizes and a ring's travel that stand until the author states others.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A mechanism test swings the left ring by 30 degrees each way along its arc while the right one stays, and weighs every hung piece. The unit tests build a low frame at an author's own sizes, swing a ring sideways and turn it a quarter, limit its travel, and report a ring without a weight or one that rises over the beam. The gym case spaces the hinges and reads both grips. Until continuous integration runs them on this source, the section stays open.

- satisfied: false
