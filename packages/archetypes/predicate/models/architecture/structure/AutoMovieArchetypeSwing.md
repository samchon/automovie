# src/models/architecture/structure/AutoMovieArchetypeSwing.ts#AutoMovieArchetypeSwing.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Two posts, a beam and the ground beneath are declared as the frame. The seat is a model of its own that hangs from the pivot. Constraints keep the seat between the posts and the hand's grip between seat and pivot.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The span is the seat's width with an allowance each side, and the marked ground is twice the pivot's height long, both stated as authored layout. The three constraints in `createSwingArchetype.ts` are fit formulas particular to this model. The one on the posts compares the seat's width alone, without the chains or a seat that sways aside. The repair is a declared relation that keeps parts clear of one another and a grip on its bar, which the SDK does not have yet.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `AutoMovieArchetypeSwing.test.ts` refuses a seat that could not hang below its chain grips. It checks the fixed grip above the seat that this frame hangs.

- satisfied: true

# src/models/architecture/structure/AutoMovieArchetypeSwing.ts#AutoMovieArchetypeSwing.seat

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The seat hangs by two straight chains from an origin on the pivot axis, with a hand site on each chain and the seat itself. The chains are stiff rods in the seat's body, so they neither fold nor slacken; the repair in `declareSwingSeat.ts` is to declare them as lines.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its hanging length is one law, the pivot less the clearance. Everything below is placed on the compiled seat. The two constraints in `declareSwingSeat.ts` that keep the whole grip on the chain are fit formulas particular to this model. The repair is a declared relation that keeps a grip's length on its bar, which the SDK does not have yet.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The unit test hangs the seat by that length and shows that clearance, depth and grip each change the compiled model. The seat case compares its width and depth with the swing's.

- satisfied: true
