# src/models/architecture/structure/AutoMovieArchetypeSwing.ts#AutoMovieArchetypeSwing.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Two posts, a beam and the ground beneath are declared as the frame. Constraints keep the seat between the posts and the hand's grip between seat and pivot.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The span is the seat's width with an allowance each side, and the marked ground is twice the pivot's height long, both stated as authored layout.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `AutoMovieArchetypeSwing.test.ts` refuses a seat that could not hang below its chain grips. It checks the fixed grip above the seat that this frame hangs.

# src/models/architecture/structure/AutoMovieArchetypeSwing.ts#AutoMovieArchetypeSwing.seat

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The seat hangs by two straight chains from an origin on the pivot axis, with a hand site on each chain and the seat itself. The chains are stiff rods in the seat's body.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its hanging length is one law, the pivot less the clearance. Everything below is placed on the compiled seat.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The unit test hangs the seat by that length and shows that clearance, depth and grip each change the compiled model. The seat case compares its width and depth with the swing's.
