# src/models/animals/domestic/AutoMovieArchetypeDonkey.ts#AutoMovieArchetypeDonkey.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory `AutoMovieArchetypeDonkey.create` delegates to `createDonkeyArchetype`, which configures the equid producer with the stored donkey profile; that producer draws the dimensions with `AutoMovieCoreModelCompiler.draw`, declares the quadruped body and tack from the profile, and compiles with `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The profile and producer helpers retain the donkey's cited figures, bands, data and own-dimension ratios evaluated through core `derive`; no solver, geometry computation or moved calculation is hidden on the call path.
