# src/architecture/building/AutoMovieArchetypeDoor.ts#AutoMovieArchetypeDoor.hingeResistance

## @evidence ../../../../src/architecture/building/AutoMovieArchetypeDoor.ts#AutoMovieArchetypeDoor.hingeResistance

This door reader returns an admission of `IAutoMovieHingeResistance`. The family adapter `src/internal/building-openings/readDoorHingeResistance.ts#readDoorHingeResistance` checks for the hinge affordance to preserve the sliding door refusal. It names the hinge, pull site and declared force for `src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.jointResistance`. The model compiler service `@automovie/core#AutoMovieCoreCompiledModel.jointResistance` computes both inertia and the moment of that force.