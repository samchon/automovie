# src/props/equipment/AutoMovieArchetypeStageFencingProp.ts#AutoMovieArchetypeStageFencingProp.create

## @evidence ../../../../src/props/equipment/AutoMovieArchetypeStageFencingProp.ts#AutoMovieArchetypeStageFencingProp.create

The fencing family passes its foil, epee or sabre parameters to `internal/stage-prop-geometry/createStageBladePropArchetype.ts#createStageBladePropArchetype`. The model compiler’s `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` checks the choice and length. The adjacent `declareStageBladeProp.ts#declareStageBladeProp` declares how the compiler scales the selected family profile by that length and declares a round guard, power grip and capped shaft. Only the sabre profile requests a bow and edge among those three choices. The family returns `AutoMovieArchetype.IConstruction` through `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`. Its call to `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` resolves the guard, grip and tip geometry and mass properties.

`AutoMovieCoreModelCompiler.derive` limits the radius of the grip. For a sabre, `sumArchetypeTerms` submits the guard bow offsets and the centre and extent of the edge to that compiler.
