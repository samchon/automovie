# src/models/animals/domestic/AutoMovieArchetypeCat.ts#AutoMovieArchetypeCat.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

One adult cohort row, two ear plates and the shared quadruped's bars, joints and skin are declared. Joints between bars, the coat and the barrel's radii for the stated girth are worked out by the compiler.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The row's measures are written as shares of the withers height and scaled back by it, the compiler's ellipse law gives the head's radius for its taped circumference, and the trunk is the snout-to-sacrum length less the head and an authored neck. The fore stance is a set of authored whole degrees that keeps the shoulders inside the barrel. No joint position, mass distribution or contact is worked out here. The bare reference mass is used only when neither a mass, a lead nor equipment is stated.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `quadrupedModels.test.ts` refuses a cat of no mass on its own field, and `quadrupedKinds.test.ts` compiles the cat through the general entry. A case stands it on the ground, reads the head's radius against its tape circumference and weighs the bare reference mass. No test compares its limbs with the reference measures.

- satisfied: false
