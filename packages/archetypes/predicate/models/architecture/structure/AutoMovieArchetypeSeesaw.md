# src/models/architecture/structure/AutoMovieArchetypeSeesaw.ts#AutoMovieArchetypeSeesaw.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

This declares the post that a seesaw rocks on and the ground under it. A limit keeps the beam longer than the post is wide. Nothing in `declareSeesaw.ts` states that the level or rocking beam stays above the ground, so a pivot lower than half the beam is accepted. The repair is a declared relation that keeps parts clear of one another, which the SDK does not have yet.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The post ends half a beam below the pivot. Every measure is an author's parameter, and there is no seed.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `AutoMovieArchetypeSeesaw.test.ts` rocks the beam about its pivot over this post for two beam lengths.

# src/models/architecture/structure/AutoMovieArchetypeSeesaw.ts#AutoMovieArchetypeSeesaw.beam

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The beam is centred on its pivot with a seat and a handle bar at each end. Rocking it is a motion's business. Nothing in `declareSeesawBeam.ts` states that the two handles keep clear of each other, so on a short beam they are accepted although they meet at the pivot. The repair is a declared relation that keeps parts clear of one another, which the SDK does not have yet.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Seat tops, bar height and grips add up the author's rises, insets and offsets. The two ends come from one table with opposite signs.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The unit test seats a rider at each end behind a handle, facing the pivot. The seat case checks how far the front seat lies in from the end and above the beam.
