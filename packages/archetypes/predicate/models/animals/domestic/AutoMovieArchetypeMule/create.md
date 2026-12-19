# src/models/animals/domestic/AutoMovieArchetypeMule.ts#AutoMovieArchetypeMule.create

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeMule.create` draws a mule's sex, size and tack profile and builds the equid with its ear plates; `archetypeFamilies.test.ts` checks the sound model, band extrema and refusals (currently reporting the recorded tempo band), `recordedFigures.test.ts` checks the tempo record, and `AutoMovieArchetypeMule.test.ts` checks the sex profile's figures and transferred ears.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory `AutoMovieArchetypeMule.create` delegates to `createMuleArchetype`, which builds a sex profile from the stored mule figures and configures the equid producer; the producer draws the dimensions with `AutoMovieCoreModelCompiler.draw`, declares the body and tack, and compiles with `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The profile and producer helpers retain the mule's cited sex figures, bands, horse body data and ear ratios evaluated through core `derive`; no geometry solver or moved calculation is hidden on the call path.
