# src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.jointResistance

## @evidence ../../../src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.jointResistance

This shared reader forwards the rest model, joint id and pull declaration to `@automovie/core#AutoMovieCoreCompiledModel.jointResistance`. The model compiler resolves the turning axis and pull site, checks the force and combines the carried inertia with the resisting torque. The reader returns its admission of `IAutoMovieHingeResistance` unchanged.