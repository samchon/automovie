# src/models/animals/domestic/AutoMovieArchetypeCat.ts#AutoMovieArchetypeCat.create

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeCat.create` builds the fixed-shape cat from its authored mass and tempo; `quadrupedKinds.test.ts` builds the cat kind through the quadruped dispatcher and `quadrupedModels.test.ts` checks that a nonpositive mass is refused naming the mass field.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory `AutoMovieArchetypeCat.create` delegates to `createCatArchetype`, which admits the authored mass and tempo, draws dimensions with `AutoMovieCoreModelCompiler.draw` from the cat reference figures, builds the species' own body proportions, declares the shared quadruped body through `declareQuadrupedAnimal`, and compiles the declaration with `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The call path helpers only record the cat's cited reference measures, own-dimension proportions, anchors and parameter findings; all geometry, placement, mass and checks are computed by the Core model compiler and shared declaration services.
