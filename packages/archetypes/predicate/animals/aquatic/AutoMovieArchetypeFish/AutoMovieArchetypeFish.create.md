# src/animals/aquatic/AutoMovieArchetypeFish.ts#AutoMovieArchetypeFish.create

## @evidence ../../../../src/animals/aquatic/AutoMovieArchetypeFish.ts#AutoMovieArchetypeFish.create

The entry of the trout family. It defaults absent parameters to an empty record and returns `IConstruction` of the articulated fish.

It calls `packages/archetypes/src/internal/fish-geometry/createFish.ts#createFish`, which:

- draws the length with `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) from the sourced band in `fish-geometry/FISH_BANDS.ts`, built by `core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres`, with units from `FISH_UNITS`;
- states the model with `fish-geometry/declareFish.ts#declareFish`;
- builds it with `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` (model compiler).

`declareFish` returns `IAutoMovieModelDeclaration`: six links between seven octagonal stations, hinge joints of 45 degrees each way, parent and child anchors for each link and fin, and two extrusions for the median fins. The dimensions it writes, such as link length, half-depth, fin outlines and pectoral span, are shares of the trout's own drawn length evaluated by `sumArchetypeTerms` through Core's `derive`. The compiler's `scaledLoft` expands the fixed `OCTAGON` and `PECTORAL_FACE` outlines at their declared scales and offsets into the body and pectoral fin sections. The mass is not evaluated by the family: it states FishBase's length-weight power law as `IAutoMovieModelLaw` and `@automovie/core#AutoMovieCoreModelCompiler.derive` computes it. Placement of every part, joint frames and inertia are computed by the model compiler.
