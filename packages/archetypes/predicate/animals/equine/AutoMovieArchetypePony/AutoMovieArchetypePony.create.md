# src/animals/equine/AutoMovieArchetypePony.ts#AutoMovieArchetypePony.create

## @evidence ../../../../src/animals/equine/AutoMovieArchetypePony.ts#AutoMovieArchetypePony.create

This family returns an equine `IConstruction` through `src/internal/quadruped-anatomy/createPonyArchetype.ts#createPonyArchetype`. For each entry in PONY_RECIPE_MEASURES, `src/internal/quadruped-anatomy/profilePonyRecipe.ts#profilePonyRecipe` combines the breed figures with the pony bands, provisional bone bands and horse body. `src/internal/equine-body-placement/lengthsEquineIndices.ts#lengthsEquineIndices` passes small-pony indices to the model compiler's `derive` for the bone fractions.

`src/internal/equine-equipment/createEquidArchetype.ts#createEquidArchetype` passes these options and the requested breed to Core's `draw`. The pony bands include the horse tempo coordinate, which stays in the drawn dimensions. Local `declareEquid` uses `lengthenEquid` for bone substitutions and `massEquineArchetype` for the compiler's fallback mass law. It combines the forms from `declareEquineTack` and `declareEquineSites` with the body declaration from `src/internal/quadruped-anatomy/declareQuadrupedBody.ts#declareQuadrupedBody`. `src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` leaves geometry and physical properties to Core. The pony recipe performs no stride timing.
