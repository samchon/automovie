# src/props/household/AutoMovieArchetypeLighter.ts#AutoMovieArchetypeLighter.create

## @evidence ../../../../src/props/household/AutoMovieArchetypeLighter.ts#AutoMovieArchetypeLighter.create

`create` is an archetype of a pocket lighter. It declares the case, the spark wheel knob, the gas `valve` button, the `grip` and `flame` sites, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/handheld-accessories/createLighterArchetype.ts#createLighterArchetype`, which calls:

- `packages/archetypes/src/internal/handheld-accessories/drawSmoking.ts#drawSmoking`, which holds the draw data: the two recorded lighters.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which takes the model's figures.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), which computes the wheel radius, body height, wheel half width, axle and valve places and the flame's place. The wheel strut's other end is that half width with its sign reversed.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The control travels are estimate constants. The meshes, joint frames and mass properties are computed by the model compiler.

The compiler derives the opposite axle endpoint's lateral offset through `sumArchetypeTerms`.
