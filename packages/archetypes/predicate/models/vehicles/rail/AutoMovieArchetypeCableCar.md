# src/models/vehicles/rail/AutoMovieArchetypeCableCar.ts#AutoMovieArchetypeCableCar.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A grip stays on the cable while one hinge carries the hanger, the cabin, its benches and a pair of leaves that slide apart together. The cable is not part of it, and neither is the towing.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Walls fill what the doorway leaves of the cabin's side, as differences of the stated sizes, and each leaf is half the doorway and opens by its own width. The swing, the grip and the weight of a bench are inputs of the build with authored defaults. Five constraints in `createCableCarArchetype.ts` keep the doorway, the open leaves, the windows and the benches inside the cabin by sums that are particular to this model. They leave when a general check refuses the same sizes.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The cable-car cases find the cabin hanging from the grip and its floor below by hanger and cabin, open the doors to their stated width and swing the cabin with the cable's point staying, measure a small car of other sizes and build, and refuse a doorway whose open leaves would pass the cabin. The small car has not run yet.

- satisfied: false
