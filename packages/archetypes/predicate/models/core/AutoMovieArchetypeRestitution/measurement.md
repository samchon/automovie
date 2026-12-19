# src/models/core/AutoMovieArchetypeRestitution.ts#AutoMovieArchetypeRestitution.measurement

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeRestitution.measurement` finds an exact published material-pair and impact-speed row or returns null for an unmatched pair; `AutoMovieArchetypeRestitution.test.ts` checks both a published measurement and a different-counterface null.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Delegates the published material-pair and impact-speed lookup to `AutoMovieCoreModelMaterial.restitution`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The method only forwards the two materials and speed to the core material table; the measurement is looked up in Core.
