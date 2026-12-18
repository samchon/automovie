# src/models/animals/wildlife/AutoMovieArchetypeCamel.ts#AutoMovieArchetypeCamel.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory `AutoMovieArchetypeCamel.create` delegates to `createCamel`, which admits the authored mass, lead and equipment, draws a whole cohort with `AutoMovieCoreModelCompiler.draw` from the stored Mauritanian figures, builds the camel's own body proportions, declares the hump, lead and optional equipment with anchors, and compiles the declaration with `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The call path helpers only hold cited camel cohort measures, own-dimension proportions, anchors, limits and refusal findings; equipment fit uses the Core model compiler services, and geometry, placement, mass and checks are computed by Core.
