# src/gym/AutoMovieArchetypeJumpRope.ts#AutoMovieArchetypeJumpRope.create

## @evidence ../../../src/gym/AutoMovieArchetypeJumpRope.ts#AutoMovieArchetypeJumpRope.create

`create` is an archetype family. It declares a skipping rope: two handles and a cord, straight on the floor or as a staged loop with its turning axis, the grip sites, the cord's top and the mass. A crank joint states how the loop may turn, not a motion. It returns `AutoMovieArchetype.IConstruction`.

It hands `params` and `seed` to `packages/archetypes/src/internal/training-apparatus/createJumpRopeArchetype.ts#createJumpRopeArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which picks cable and handle figures, draws the free dimensions from their bands and holds the loop's two inequalities, stated as constraints.
- `packages/archetypes/src/internal/training-apparatus/declareJumpRope.ts#declareJumpRope`, which calls `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler) for half the cord's width, the handles' radius and outer ends, the loop's straight legs, the loop's cable length and the cord's top. It uses `AutoMovieCoreModelCompiler.fits` with an open lower bound of zero on the derived leg length to include both straight legs only when they have positive length. The cord's radius is half a constant; a constant sign only mirrors the two sides.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The archetype it constructs prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The arc's placement, the meshes, the mass properties, the joint and the site frames are computed by the model compiler.
