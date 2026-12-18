# src/models/animals/domestic/AutoMovieArchetypeMule.ts#AutoMovieArchetypeMule.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory `AutoMovieArchetypeMule.create` delegates to `createMuleArchetype`, which builds a sex profile from the stored mule figures and configures the equid producer; the producer draws the dimensions with `AutoMovieCoreModelCompiler.draw`, declares the body and tack, and compiles with `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The profile and producer helpers retain the mule's cited sex figures, bands, horse body data and ear ratios evaluated through core `derive`; no geometry solver or moved calculation is hidden on the call path.
