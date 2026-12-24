# src/models/props/household/AutoMovieArchetypePetBowl.ts#AutoMovieArchetypePetBowl.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The floor bowl is a hollow cone on a rubber ring, and the scoop a hollow cup with a straight handle. Both are single rigid bodies with their inner floor open to the mouth. The food bag is four thin walls on a floor with a block of food inside, one rigid body as well: its film does not give under a hand, and its food does not pour. Repair: `createFoodBagArchetype.ts` waits for a thin film and a loose filling in the compiler.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Sums and halves of the author's thicknesses place the wall, rim and foot, and the bag's food fills the width and depth left between its walls. The bowl's weight is its stated mass; its wide base is a constraint, and whether it tips is not asked here. The bag can be held anywhere along its side, so no hand's place or size stands in it. How dense the food is beside the film is an input with an authored stock value.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The pet-bowl cases drop a line through either mouth to the floor without crossing the vessel, compare the hollow's depth with the author's figures and weigh both. They measure the bag, its fill and the open space above the food. They report a foot ring without a middle, a rim wider than the base, a cup shallower than its wall, one that narrows to its rim and a bag filled above its top. The case that weighs a bag of denser food is written and has not run. Repair: run it in CI.

- satisfied: false
