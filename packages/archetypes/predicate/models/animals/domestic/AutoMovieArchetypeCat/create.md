# src/models/animals/domestic/AutoMovieArchetypeCat.ts#AutoMovieArchetypeCat.create

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeCat.create` builds the fixed-shape cat from its authored mass and tempo; `quadrupedKinds.test.ts` builds the cat kind through the quadruped dispatcher and `quadrupedModels.test.ts` checks that a nonpositive mass is refused naming the mass field.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory `AutoMovieArchetypeCat.create` delegates to `createCatArchetype`, building the cat's body profile from reference figures and returning an `IAutoMovieModelDeclaration` through `declareQuadrupedAnimal` with mass/tempo limits and quadruped parts for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The cat call path helpers record only cited reference measures, authored body proportions, anchors and declaration limits; the model compiler computes all dimension validation, geometry, placement, mass and checks.
