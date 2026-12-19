# src/models/animals/wildlife/AutoMovieArchetypeDeer.ts#AutoMovieArchetypeDeer.create

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeDeer.create` draws the Boso sika cohort and declares symmetric antlers, lead and body from the cohort and option inputs; `quadrupedKinds.test.ts` builds the deer kind, `quadrupedModels.test.ts` and `domesticAnimalCases.ts` check symmetric antlers, the antler-off form and the combined female-antler and missing-mass refusals.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory `AutoMovieArchetypeDeer.create` delegates to `createDeerArchetype`, which admits the authored cohort, mass, antlers and lead, draws the dimensions with `AutoMovieCoreModelCompiler.draw` from the stored Boso sika figures, builds the deer's own body proportions, declares the antlers and optional lead with anchors, and compiles the declaration with `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The call path helpers only hold cited deer cohort measures, own-dimension proportions, anchors, limits and refusal findings; geometry, placement, mass and checks are computed by the Core model compiler and shared declaration services.
