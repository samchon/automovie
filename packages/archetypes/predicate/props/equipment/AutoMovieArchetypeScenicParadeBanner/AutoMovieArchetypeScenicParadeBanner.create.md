# src/props/equipment/AutoMovieArchetypeScenicParadeBanner.ts#AutoMovieArchetypeScenicParadeBanner.create

## @evidence ../../../../src/props/equipment/AutoMovieArchetypeScenicParadeBanner.ts#AutoMovieArchetypeScenicParadeBanner.create

The parade banner family passes the fixed measures and seed through `internal/handheld-accessories/createScenicParadeBannerArchetype.ts#createScenicParadeBannerArchetype` to `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw`. Its sibling `declareScenicParadeBanner.ts#declareScenicParadeBanner` describes a panel, two cylinders and a face in `IAutoMovieModelDeclaration`. Each grip spans the difference between the family’s pole and panel heights. The declaration connects the pole tops to opposite panel edges. The model adapter `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` returns `AutoMovieArchetype.IConstruction` after `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` places both poles and resolves grip frames and mass properties.

The compiler evaluates the pole radius and the difference between pole and panel heights through `sumArchetypeTerms`. Both grips share the midpoint of that bare span.
