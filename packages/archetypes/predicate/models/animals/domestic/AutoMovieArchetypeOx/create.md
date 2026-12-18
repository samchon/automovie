# src/models/animals/domestic/AutoMovieArchetypeOx.ts#AutoMovieArchetypeOx.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory `AutoMovieArchetypeOx.create` delegates to `createOxArchetype`, which admits the authored mass, lead and equipment, draws dimensions with `AutoMovieCoreModelCompiler.draw` from the stored Kathani figures, builds the ox's own body proportions, declares the head, horns, lead and optional equipment with anchors, and compiles the declaration with `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The call path helpers only hold cited ox measures, own-dimension proportions, anchors, limits and refusal findings; equipment fit uses the Core model compiler's `fits` and `draw` services, and geometry, placement, mass and checks are computed by Core.
