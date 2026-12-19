# src/models/animals/domestic/AutoMovieArchetypeDog.ts#AutoMovieArchetypeDog.create

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeDog.create` draws the Husky cohort and declares its body, cells and optional collar lead from mass, tempo and collar options; `quadrupedModels.test.ts` checks the cells, lead, tempo draws and independent refusals, and `domesticAnimalCases.ts` checks the collar lead contact, its stated length and refused nonpositive figures.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory `AutoMovieArchetypeDog.create` delegates to `createDogArchetype`, which admits mass, tempo and collar figures, draws a whole Husky cohort with `AutoMovieCoreModelCompiler.draw`, derives the collar-width bound from the neck length through `AutoMovieCoreModelCompiler.derive`, declares the body, ears and optional lead with anchors, and compiles the declaration with `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The call path helpers only hold cited dog cohort measures, own-dimension proportions, anchors, limits and refusal findings; geometry, placement, mass and checks are computed by the Core model compiler and the shared declaration helpers.
