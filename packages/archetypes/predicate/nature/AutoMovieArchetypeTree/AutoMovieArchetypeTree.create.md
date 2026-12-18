# src/nature/AutoMovieArchetypeTree.ts#AutoMovieArchetypeTree.create

## @evidence ../../../src/nature/AutoMovieArchetypeTree.ts#AutoMovieArchetypeTree.create

This family returns an `IConstruction` for a standing tree. In `src/internal/vegetation-geometry/createTreeArchetype.ts#createTreeArchetype` the species selects its bands and the branch count selects bare or branched inputs. The model compiler at `@automovie/core#AutoMovieCoreModelCompiler.draw` draws the free dimensions and refuses invalid choices before construction.

The recipe in `src/internal/vegetation-geometry/declareTree.ts#declareTree` supplies the Jenkins coefficients, moisture, dimensions and site offsets to `@automovie/core#AutoMovieCoreModelCompiler.derive`. That service evaluates diameter in centimetres, dry and green mass, both stem contributions, crown depth, radii and branch reaches. The recipe states the trunk, optional repeated strut and sites, crown and optional oak growth and foliage as an `IAutoMovieModelDeclaration`. The shared entry `src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` sends it to `@automovie/core#AutoMovieCoreModelCompiler.compile` for geometry, connections and distribution of the remaining mass.
