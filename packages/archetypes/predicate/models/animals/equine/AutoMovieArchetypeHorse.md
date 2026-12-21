# src/models/animals/equine/AutoMovieArchetypeHorse.ts#AutoMovieArchetypeHorse.create

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeHorse.create` draws the horse's breed, tack, seat and free dimensions and declares its body and tack contacts; `archetypeFamilies.test.ts` checks its sound default, band extrema and refusals (currently reporting the recorded tempo band), `equineTack.test.ts` and `tackCases.ts` check saddle, harness, pack and alternate tack contacts, and `sideSaddleSeeds.test.ts`, `leapingHead.test.ts` and `stirrup.test.ts` check the side-saddle and stirrup promises, and `AutoMovieArchetypeHorse.test.ts` checks that each saddled stirrup's tread surface spans its own iron's tread edge to edge across its depth and width, and that an authored withers height, stirrup drop and tempo outside their bands are each refused by name.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The public horse factory delegates to the shared equid declaration builder `createEquidArchetype`, returning an `IAutoMovieModelDeclaration` with breed, tack, seat, rein, dimension limits, body parts, connections, joints, sites and mass for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The horse call path assembles plain equid profile, tack and option declaration records only, leaving dimension drawing, body assembly, rigging, mass properties and contact frames to the model compiler with no hidden solver or geometry calculation.
