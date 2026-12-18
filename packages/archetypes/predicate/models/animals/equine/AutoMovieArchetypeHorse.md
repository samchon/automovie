# src/models/animals/equine/AutoMovieArchetypeHorse.ts#AutoMovieArchetypeHorse.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The public factory delegates to the shared equid producer, which chooses its breed, tack, seat and rein through `AutoMovieCoreModelCompiler.draw` and passes only declared dimensions, tack parts, connections, joints, sites, materials and mass properties to `AutoMovieArchetype.compile`. The model compiler and the shared quadruped body build every placed part, mass, joint and contact.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The call path assembles profile, tack and option records only; its compiler calls are the genuine model compiler draw, compile, derive and fixed-band services, and no loft, sweep, boolean, mass sum, solver, search or hidden calculation runs in the family.
