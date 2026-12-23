# src/models/sport/field/AutoMovieArchetypePoolEdge.ts#AutoMovieArchetypePoolEdge.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A wall with a resting ledge is the edge of a pool, and a starting platform with a sloped top and a backstroke grip may stand on it. The compiler carries the pedestal up to the tilted top; the water itself is another model.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Depths, heights and slope are the federation's or the author's, and the pedestal stands the author's hand room behind the bar. Nothing in `createPoolEdgeArchetype.ts` states that the bar keeps clear of the platform's front, so a grip 0.52 m high under a platform 0.6 m high that falls 10 degrees is accepted and runs into it. The repair is a declared relation that keeps parts clear of one another, which the SDK does not have yet.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Unit tests put the ledge 1.2 m under water, join the pedestal to the top, set it the hand's room behind the bar, and keep the front edge inside the wall's line. A case measures the water 0.3 m below the deck and the wall 1.35 m deeper.

- satisfied: true
