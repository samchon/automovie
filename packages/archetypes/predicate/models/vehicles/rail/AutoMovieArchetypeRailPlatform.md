# src/models/vehicles/rail/AutoMovieArchetypeRailPlatform.ts#AutoMovieArchetypeRailPlatform.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A stretch of platform is an edge strip and a deck behind it, both solid down to rail level. It offers the surface to stand on and the edge toward the train, in the axes of the vehicle beside it.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The vehicle's width, the gap, the height, length, depth and strip stand in `BUILD`, and an author replaces any of them. Density is stated in place of a mass, which the compiler integrates.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A case in `railCarriageCases.ts` builds a platform 4 m deep for a tram 2.65 m wide and measures its edge, height and depth. No run has shown it yet. Repair: read the case in the next CI run.

- satisfied: false
