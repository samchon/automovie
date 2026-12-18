# src/models/vehicles/rail/AutoMovieArchetypeRailCarriage.ts#AutoMovieArchetypeRailCarriage.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the seat-height dimension through `AutoMovieCoreModelCompiler.draw` and compiles only declared body, door, seat, running-gear, repeat, joint, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, repeated bays, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble fixed recipe declaration rows and option data; the compiler-owned calls are genuine model compiler `draw` and `compile` services, and no hidden loft, sweep, boolean, mass sum, solver or placement routine remains.

# src/models/vehicles/rail/AutoMovieArchetypeRailCarriage.ts#AutoMovieArchetypeRailCarriage.createPlatform

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws an empty dimension set through `AutoMovieCoreModelCompiler.draw` and compiles only declared platform boxes, sites and concrete density through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers only build declaration rows from the published platform dimensions; the compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement calculation.
