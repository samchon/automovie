# src/models/animals/aquatic/AutoMovieArchetypeFish.ts#AutoMovieArchetypeFish.create

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeFish.create` builds the trout's body chain from its drawn length and mass; `archetypeFamilies.test.ts` verifies its sound default, band extremes and out-of-band refusals, `animalAndAircraftModels.test.ts` checks the segment-5 fins and each hinge's -45 to 45 degree limits, and `AutoMovieArchetypeFish.test.ts` checks over 200 seeds that the measured total length stays inside the Missouri Department of Conservation's 254 to 381 mm, that the mass is FishBase's W = 0.00933 L^3.03 at the measured length, that the snout lies at the origin and the body's belly on Y = 0, and that the hinges stand one equal link apart behind the snout and chain head to tail in the rig.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory `AutoMovieArchetypeFish.create` delegates to `createFish`, which draws the free dimensions with `AutoMovieCoreModelCompiler.draw`, declares the straight chain of parts, connections, hinges and fins in `declareFish`, derives the mass from the cited FishBase length-weight law through `AutoMovieCoreModelCompiler.derive`, and compiles the declaration with `AutoMovieArchetype.compile`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The declaration helper `declareFish` only holds cited outline data, own-dimension profile values, shape directives, anchors and joint limits; the loft shapes, placement, mass and checks are computed by the Core model compiler services.
