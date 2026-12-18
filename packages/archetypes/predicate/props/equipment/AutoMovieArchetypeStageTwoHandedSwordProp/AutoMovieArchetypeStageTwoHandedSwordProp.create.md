# src/props/equipment/AutoMovieArchetypeStageTwoHandedSwordProp.ts#AutoMovieArchetypeStageTwoHandedSwordProp.create

## @evidence ../../../../src/props/equipment/AutoMovieArchetypeStageTwoHandedSwordProp.ts#AutoMovieArchetypeStageTwoHandedSwordProp.create

The two-handed sword family overrides the selector with `longsword` in its call to `internal/stage-prop-geometry/createStageBladePropArchetype.ts#createStageBladePropArchetype`. The model compiler’s `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` admits the specified or catalogue length. In the same directory `declareStageBladeProp.ts#declareStageBladeProp` declares the crossguard as a rounded strut with opposite offsets from the grip top. The blade profile sets the two-hand hold and cap proportions in `IAutoMovieModelDeclaration`. The model adapter `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` wraps the placement, site and mass results of `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` as `AutoMovieArchetype.IConstruction`.

`sumArchetypeTerms` submits the crossguard reach and its opposite offset to `AutoMovieCoreModelCompiler.derive`. The compiler caps the grip radius with the law's `most` field.
