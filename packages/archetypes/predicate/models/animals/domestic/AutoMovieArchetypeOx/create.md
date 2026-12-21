# src/models/animals/domestic/AutoMovieArchetypeOx.ts#AutoMovieArchetypeOx.create

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeOx.create` draws the Kathani ox and its horns, lead and optional yoke or pack; `quadrupedKinds.test.ts` builds the ox kind, `quadrupedModels.test.ts` checks symmetric horns and independent field refusals, and `domesticAnimalCases.ts` checks the roping target positions and refused mass.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory `AutoMovieArchetypeOx.create` delegates to `createOxArchetype`, returning an `IAutoMovieModelDeclaration` with Kathani ox body proportions, mass/lead/equipment limits, horns, optional yoke or pack and shared quadruped body parts for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The ox call path helpers emit only cited Kathani ox measures, body proportions, anchors and equipment declaration limits; the model compiler computes all dimension validation, geometry, placement, mass and checks.
