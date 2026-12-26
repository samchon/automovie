# src/models/vehicles/water/AutoMovieArchetypePullingBoat.ts#AutoMovieArchetypePullingBoat.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model through the SDK. Setting `detail` to `"high"` rounds the outside of each plank between the keel and the gunwale. Omit it or use `"low"` for the original surfaces.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The pulling boat delegates the launch form and its thwart count to `createBoatArchetype`. The side drawings in `declareBoat` use the launch's sections, leaving the paired rowing stations and their sweeps in the shared declaration.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/vehicles/water/AutoMovieArchetypeBoat.test.ts` checks that the pulling boat gives the launch declaration at both detail levels and by default. It checks the launch length from the outer plank endpoints and requires a finding for a nonpositive length.

- satisfied: true
