# src/models/animals/domestic/AutoMovieArchetypeCat.ts#AutoMovieArchetypeCat.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

One adult cohort row, two ear plates and the shared quadruped's bars, joints and skin are declared. An author's `build` replaces the height, the girth, any proportion and any joint range. Joints between bars, the coat and the barrel's radii for the stated girth are worked out by the compiler. In `declareQuadrupedEntity.ts` the body still says which way each leg folds as it swings and names the kind of each contact. Repair: contacts without a kind, and a gait that folds a leg by its joints' limits.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The row's measures are written as shares of the withers height and scaled back by it, so one stated height sizes the whole cat. The compiler's ellipse law gives the head's radius for its taped circumference. No joint position, mass distribution or contact is worked out here. The bare reference mass is used only for the bare cat of the measured size and shape; any other cat must state its own.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `quadrupedModels.test.ts` reports a cat of no mass on its own field, keeps the measured weight under a new coat and asks for one with a new height. A case stands the cat on the ground, reads the head's radius against its tape circumference and weighs the bare reference mass. The test of the coat and the height is written and has not run, and no test compares the limbs with the reference measures. Repair: run them in CI and add that comparison.

- satisfied: false
