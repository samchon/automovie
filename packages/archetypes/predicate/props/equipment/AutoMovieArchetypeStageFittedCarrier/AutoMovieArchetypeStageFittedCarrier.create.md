# src/props/equipment/AutoMovieArchetypeStageFittedCarrier.ts#AutoMovieArchetypeStageFittedCarrier.create

## @evidence ../../../../src/props/equipment/AutoMovieArchetypeStageFittedCarrier.ts#AutoMovieArchetypeStageFittedCarrier.create

The fitted carrier family supplies a display length, defaulting to the longsword entry, through `internal/stage-prop-geometry/createStageFittedCarrierArchetype.ts#createStageFittedCarrierArchetype`. After `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` admits that length, `declareStageFittedCarrier.ts#declareStageFittedCarrier` in the same folder states the channel depth and opening from fixed profile ratios, gap, wall thickness and display length. Its `IAutoMovieModelDeclaration` joins four walls to a base and names the mouth, opening, seated and belt sites. It never queries a second model. The adapter `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` returns `AutoMovieArchetype.IConstruction` from `AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile`, which places the walls and computes socket frames and mass properties.

`sumArchetypeTerms` sends the channel and opening laws to `AutoMovieCoreModelCompiler.derive`. The sockets use the resulting channel depth and the specified gap, and the belt offset uses half the outer width.
