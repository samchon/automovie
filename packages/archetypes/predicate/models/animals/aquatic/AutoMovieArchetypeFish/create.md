# src/models/animals/aquatic/AutoMovieArchetypeFish.ts#AutoMovieArchetypeFish.create

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeFish.create` builds the trout's body chain from its drawn length and mass; `archetypeFamilies.test.ts` verifies its sound default, band extremes and out-of-band refusals, `animalAndAircraftModels.test.ts` checks the segment-5 fins and each hinge's -45 to 45 degree limits, and `AutoMovieArchetypeFish.test.ts` checks over 200 seeds that the measured total length stays inside the Missouri Department of Conservation's 254 to 381 mm, that the mass is FishBase's W = 0.00933 L^3.03 at the measured length, that the snout lies at the origin and the body's belly on Y = 0, and that the hinges stand one equal link apart behind the snout and chain head to tail in the rig.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory `AutoMovieArchetypeFish.create` delegates to `declareFish`, returning an `IAutoMovieModelDeclaration` with `FISH_BANDS`, the `FishBase.OncorhynchusMykiss.totalLengthWeight` draw law, straight-chain body lofts, fins, connections and hinges for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The declaration helper `declareFish` emits only cited outline data, dimension-bound arithmetic, shape directives, anchors, joint limits and the FishBase mass-law descriptor; the model compiler computes loft meshes, placement, mass and checks.
