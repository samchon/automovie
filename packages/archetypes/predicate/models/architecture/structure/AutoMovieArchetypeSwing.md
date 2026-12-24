# src/models/architecture/structure/AutoMovieArchetypeSwing.ts#AutoMovieArchetypeSwing.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Two posts and a beam are declared as the frame, with a socket on the beam's axis for each chain. The seat is a model of its own that hangs from them, and the ground belongs to the place.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Every measure is the author's and a dimension of the draw. The posts stand an authored allowance outside the seat's edges. The rows on the grips and on the seat between its posts in `createSwingArchetype.ts` are fit formulas, and the last says nothing of a seat that sways aside. A relation between the parts of two models, which the compiler does not have yet, replaces them; a `@todo` marks the place.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `AutoMovieArchetypeSwing.test.ts` hangs the chains at the frame's two sockets. It reports a seat on the ground, over its pivot, too wide for its posts or unable to hang below its chain grips. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false

# src/models/architecture/structure/AutoMovieArchetypeSwing.ts#AutoMovieArchetypeSwing.seat

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The seat hangs by two straight chains from an origin on the pivot axis, with a hand site on each chain and the seat itself. The chains are stiff rods in the seat's body, so they neither fold nor slacken. A model's declaration has no chain that bends yet; the `@todo` in `declareSwingSeat.ts` marks where it goes.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its hanging length is one law, the pivot less the clearance. Everything below is placed on the compiled seat. A relation keeps the whole of each hand's hold on its chain, read from the built parts.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The unit test hangs the seat by that length, shows that clearance, depth and grip each change the compiled model and reports a hold that runs over the pivot or into the seat. The seat case compares its width and depth with the swing's. The changed fault has not run in CI.

- satisfied: false
