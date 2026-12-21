# src/models/animals/wildlife/AutoMovieArchetypeDeer.ts#AutoMovieArchetypeDeer.create

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeDeer.create` draws the Boso sika cohort and declares symmetric antlers, lead and body from the cohort and option inputs; `quadrupedKinds.test.ts` builds the deer kind, `quadrupedModels.test.ts` and `domesticAnimalCases.ts` check symmetric antlers, the antler-off form and the combined female-antler and missing-mass refusals.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory `AutoMovieArchetypeDeer.create` delegates to `createDeerArchetype`, returning an `IAutoMovieModelDeclaration` with Boso sika cohort choices, mass/antler/lead limits, antler parts and shared quadruped body declarations for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The deer call path helpers emit only cited Boso sika cohort measures, authored body proportions, anchors and declaration limits; the model compiler resolves cohort draws, antler eligibility, geometry, placement, mass and checks.
