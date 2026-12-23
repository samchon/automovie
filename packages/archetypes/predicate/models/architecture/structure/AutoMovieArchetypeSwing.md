# src/models/architecture/structure/AutoMovieArchetypeSwing.ts#AutoMovieArchetypeSwing.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Two posts, a beam and the ground beneath are declared as the frame. The seat is a model of its own that hangs from the pivot. Nothing in `createSwingArchetype.ts` states that it swings clear of the posts, so posts thicker than the allowance beside the seat are accepted. The repair is a declared relation that keeps parts clear of one another, which the SDK does not have yet.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The span is the seat's width with an allowance each side, and the marked ground is twice the pivot's height long, both stated as authored layout.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `AutoMovieArchetypeSwing.test.ts` hangs the seat below the pivot by the pivot less the clearance. It checks the fixed grip above the seat.

# src/models/architecture/structure/AutoMovieArchetypeSwing.ts#AutoMovieArchetypeSwing.seat

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The seat hangs by two straight chains from an origin on the pivot axis, with a hand site on each chain and the seat itself. The chains are stiff rods in the seat's body. Nothing in `declareSwingSeat.ts` states that the whole grip lies on the chain, so a grip at the seat or over the pivot is accepted. The repair is a declared relation that keeps a grip's length on its bar, which the SDK does not have yet.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its hanging length is one law, the pivot less the clearance. Everything below is placed on the compiled seat.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The unit test hangs the seat by that length and shows that clearance, depth and grip each change the compiled model. The seat case compares its width and depth with the swing's.
