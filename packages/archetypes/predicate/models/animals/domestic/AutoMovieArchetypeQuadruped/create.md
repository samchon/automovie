# src/models/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.create

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeQuadruped.create` dispatches the requested kind to its species producer and refuses an unknown kind by listing the kind table; `quadrupedKinds.test.ts` builds every listed kind through this dispatcher with its own archetype name, and `domesticAnimalCases.ts`, `quadrupedModels.test.ts` and `equidBones.test.ts` verify the dispatched species' body and refusals.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory `AutoMovieArchetypeQuadruped.create` dispatches the requested species `kind` to its species declaration builder and returns that builder's `IAutoMovieModelDeclaration` (or an empty declaration with an invalid-kind choice) for the model compiler to draw and compile.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The quadruped dispatcher only routes the `kind` option to the matching species declaration builder; all dimension drawing, species validation, geometry construction and mass properties stay in the model compiler.
