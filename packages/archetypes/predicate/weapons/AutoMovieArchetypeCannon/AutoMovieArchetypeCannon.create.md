# src/weapons/AutoMovieArchetypeCannon.ts#AutoMovieArchetypeCannon.create

## @evidence ../../../src/weapons/AutoMovieArchetypeCannon.ts#AutoMovieArchetypeCannon.create

Virtual artillery set dressing in four kinds, kept as a model declaration for scenes.

The method calls `packages/archetypes/src/internal/stage-mechanisms/createCannonArchetype.ts#createCannonArchetype`; `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) settles the kind's sizes and records from `CANNON_BANDS`, `CANNON_MODELS` and `CANNON_UNITS` (data), and a table picks `declareFieldGun`, `declareNavalGun`, `declareMortar` or `declareSwivelGun` in `internal/firearm-geometry`. The field gun, with its tube and wheel sub-declarations, places parts from stored constants alone and only passes its drawn travel through. The other three take each size that depends on a drawn value from `firearm-geometry/scaleDrawnSize.ts#scaleDrawnSize` or directly from `AutoMovieCoreModelCompiler.derive` (model compiler); the naval carriage selects the taller truck through `AutoMovieCoreModelCompiler.fits` and reuses the signed hub offsets on both axles. `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` ends in `AutoMovieCoreModelCompiler.compile` and returns `AutoMovieArchetype.IConstruction`.
