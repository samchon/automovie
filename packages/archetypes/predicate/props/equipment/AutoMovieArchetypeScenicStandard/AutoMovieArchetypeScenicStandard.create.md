# src/props/equipment/AutoMovieArchetypeScenicStandard.ts#AutoMovieArchetypeScenicStandard.create

## @evidence ../../../../src/props/equipment/AutoMovieArchetypeScenicStandard.ts#AutoMovieArchetypeScenicStandard.create

The standard family returns `AutoMovieArchetype.IConstruction` through `internal/handheld-accessories/createScenicStandardArchetype.ts#createScenicStandardArchetype`. The model compiler’s `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` admits the banner or roundel choice and dimensions. In the same folder `declareScenicStandard.ts#declareScenicStandard` uses the staff radius and head span to specify the clear grip length. It declares a crossbar and box for a banner or a short round strut for a roundel, with the face anchored to the panel. The model adapter `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` passes the declaration to `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` for the fitted parts, sites and mass properties.

The staff radius, the two crossbar ends, the panel drop and the usable grip midpoint come from `sumArchetypeTerms` through `AutoMovieCoreModelCompiler.derive`. The roundel uses the same centre at both ends of its short strut.
