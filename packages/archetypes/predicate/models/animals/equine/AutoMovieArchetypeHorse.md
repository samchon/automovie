# src/models/animals/equine/AutoMovieArchetypeHorse.ts#AutoMovieArchetypeHorse.create

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeHorse.create` draws the horse's breed, tack, seat and free dimensions and declares its body and tack contacts; `archetypeFamilies.test.ts` checks its sound default, band extrema and refusals (currently reporting the recorded tempo band), `equineTack.test.ts` and `tackCases.ts` check saddle, harness, pack and alternate tack contacts, and `sideSaddleSeeds.test.ts`, `leapingHead.test.ts` and `stirrup.test.ts` check the side-saddle and stirrup promises, and `AutoMovieArchetypeHorse.test.ts` checks that each saddled stirrup's tread surface spans its own iron's tread edge to edge across its depth and width, and that an authored withers height, stirrup drop and tempo outside their bands are each refused by name.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The public factory delegates to the shared equid producer, which chooses its breed, tack, seat and rein through `AutoMovieCoreModelCompiler.draw` and passes only declared dimensions, tack parts, connections, joints, sites, materials and mass properties to `AutoMovieArchetype.compile`. The model compiler and the shared quadruped body build every placed part, mass, joint and contact.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The call path assembles profile, tack and option records only; its compiler calls are the genuine model compiler draw, compile, derive and fixed-band services, and no loft, sweep, boolean, mass sum, solver, search or hidden calculation runs in the family.
