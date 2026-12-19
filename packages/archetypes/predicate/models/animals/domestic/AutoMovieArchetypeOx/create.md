# src/models/animals/domestic/AutoMovieArchetypeOx.ts#AutoMovieArchetypeOx.create

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeOx.create` draws the Kathani ox and its horns, lead and optional yoke or pack; `quadrupedKinds.test.ts` builds the ox kind, `quadrupedModels.test.ts` checks symmetric horns and independent field refusals, and `domesticAnimalCases.ts` checks the roping target positions and refused mass.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory `AutoMovieArchetypeOx.create` delegates to `createOxArchetype`, which admits the authored mass, lead and equipment, draws dimensions with `AutoMovieCoreModelCompiler.draw` from the stored Kathani figures, builds the ox's own body proportions, declares the head, horns, lead and optional equipment with anchors, and compiles the declaration with `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The call path helpers only hold cited ox measures, own-dimension proportions, anchors, limits and refusal findings; equipment fit uses the Core model compiler's `fits` and `draw` services, and geometry, placement, mass and checks are computed by Core.
