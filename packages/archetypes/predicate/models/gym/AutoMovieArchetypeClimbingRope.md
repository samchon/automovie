# src/models/gym/AutoMovieArchetypeClimbingRope.ts#AutoMovieArchetypeClimbingRope.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The rope hangs straight from an overhead anchor and is held anywhere along its line. It is one stiff strut that neither swings nor bends under a climber.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The free end is the anchor's height less the rope's length. A limit keeps the length within the anchor's height, so no rope is left under the floor.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The gym cases find the top at the anchor and the end one length below. A mechanism test lets the rope just touch the floor and refuses the next centimetre by the name of its length.

- satisfied: true
