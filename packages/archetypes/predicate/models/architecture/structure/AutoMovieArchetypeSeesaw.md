# src/models/architecture/structure/AutoMovieArchetypeSeesaw.ts#AutoMovieArchetypeSeesaw.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

This declares the post that a seesaw rocks on and the ground under it. Limits keep the pivot above half the beam's depth and the beam longer than the post is wide. The rocking beam is a model of its own.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The post ends half a beam below the pivot. Every measure is an author's parameter, and there is no seed. The least pivot in `declareSeesaw.ts` is a clearance formula particular to this model: it keeps the level beam off the ground and says nothing of the rocking one. The repair is a declared relation that keeps parts clear of one another over a joint's travel, which the SDK does not have yet.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `AutoMovieArchetypeSeesaw.test.ts` holds this post to the shared model laws for two beam lengths. It refuses a pivot too low for the level beam and a beam shorter than the post is wide.

- satisfied: true

# src/models/architecture/structure/AutoMovieArchetypeSeesaw.ts#AutoMovieArchetypeSeesaw.beam

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The beam is centred on its pivot with a seat and a handle bar at each end. Rocking it is a motion's business; a limit keeps the two handles from meeting at the pivot.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Seat tops, bar height and grips add up the author's rises, insets and offsets. The two ends come from one table with opposite signs. The least length in `declareSeesawBeam.ts` is a clearance formula particular to this model, added up from seat, inset and handle. The repair is a declared relation that keeps parts clear of one another, which the SDK does not have yet.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The unit test seats a rider at each end behind a handle, facing the pivot. The seat case checks how far the front seat lies in from the end and above the beam. A beam so short that its handles would meet is refused, and the beam keeps the shared model laws.

- satisfied: true
