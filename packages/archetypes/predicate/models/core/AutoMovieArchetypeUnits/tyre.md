# src/models/core/AutoMovieArchetypeUnits.ts#AutoMovieArchetypeUnits.tyre

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeUnits.tyre` returns a tyre's outer diameter in metres from its section width, aspect ratio and rim inches; `AutoMovieArchetypeUnits.test.ts` checks the published 185/60R15 and 225/45R17 sizes.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Evaluates the tyre's own outer-diameter dimension from the metric section width, aspect ratio and rim inch size through `AutoMovieCoreModelCompiler.derive`; this is a unit and own-dimension formula, not a geometric or placement result.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The formula is the declared closed-form outer-diameter relation given to the core compiler's derive service, not an old solver or calculation moved into Archetypes.
