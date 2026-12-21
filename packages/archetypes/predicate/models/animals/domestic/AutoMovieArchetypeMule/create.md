# src/models/animals/domestic/AutoMovieArchetypeMule.ts#AutoMovieArchetypeMule.create

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeMule.create` draws a mule's sex, size and tack profile and builds the equid with its ear plates; `archetypeFamilies.test.ts` checks the sound model, band extrema and refusals (currently reporting the recorded tempo band), `recordedFigures.test.ts` checks the tempo record, and `AutoMovieArchetypeMule.test.ts` checks the sex profile's figures and transferred ears.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory `AutoMovieArchetypeMule.create` delegates to `createMuleArchetype`, selecting the mule sex profile and forwarding it to `createEquidArchetype` to return an `IAutoMovieModelDeclaration` of mule dimensions, ear plates, body parts, tack and mass for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The mule profile and equid declaration helpers emit only cited mule sex figures, bands, horse body data and ear declaration records without running local geometry solvers or hidden calculations.
