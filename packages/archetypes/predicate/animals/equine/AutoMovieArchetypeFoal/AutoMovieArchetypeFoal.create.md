# src/animals/equine/AutoMovieArchetypeFoal.ts#AutoMovieArchetypeFoal.create

## @evidence ../../../../src/animals/equine/AutoMovieArchetypeFoal.ts#AutoMovieArchetypeFoal.create

The foal producer returns an equine `IConstruction` from `src/internal/equine-animation-data/createFoalArchetype.ts#createFoalArchetype`. It defaults to birth and bare tack. `AutoMovieCoreModelCompiler.fits` checks the inclusive age range from birth through weaning. The producer routes an invalid age to `src/internal/seeded-parameters/refuseArchetypeOperation.ts#refuseArchetypeOperation`.

`src/internal/equine-animation-data/growthFoalArchetype.ts#growthFoalArchetype` supplies the endpoints of the height, distal and trunk laws to `AutoMovieCoreModelCompiler.derive`. The same compiler operation evaluates HEIGHT from mature stature and growth. In `src/internal/equine-animation-data/profileFoalArchetype.ts#profileFoalArchetype`, local `scale` preserves the first two limb fractions and selects the distal ones for `grow`, which also supplies the trunk law to `derive`.

The resulting profile declares withers height and inherits the horse tempo band. `src/internal/equine-equipment/createEquidArchetype.ts#createEquidArchetype` asks Core's `draw` for the remaining dimensions, including tempo. Its `declareEquid` composes the selected tack, attachment sites and `src/internal/quadruped-anatomy/declareQuadrupedBody.ts#declareQuadrupedBody`. Compiler laws supply girth and mass before `src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` builds the model. No motion is evaluated from the animal's age or tempo.
