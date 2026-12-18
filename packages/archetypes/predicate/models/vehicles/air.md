# src/models/vehicles/air/AutoMovieArchetypeAircraft.ts#AutoMovieArchetypeAircraft.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the aircraft dimensions through `AutoMovieCoreModelCompiler.draw` and passes only declared convex hulls, boxes, struts, a joint, a connection, material and mass to `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass properties and joints, including the wing area law evaluated by `derive`.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Every helper returns declaration rows or applies a genuine `AutoMovieCoreModelCompiler.derive` own-dimension law; the only compiler-owned calls are real model compiler draw, compile and derive services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

# src/models/vehicles/air/AutoMovieArchetypeHelicopter.ts#AutoMovieArchetypeHelicopter.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the helicopter dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared convex hulls, boxes, struts, joints, connections, material and mass through `AutoMovieArchetype.compile`; the model compiler computes all placed geometry, mass and joint frames.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers only assemble dimension coordinates and declaration rows; the compiler-owned calls are genuine model compiler `draw` and `compile` services, and no hidden solver, search, loft, sweep, boolean, mass sum or placement routine remains.

# src/models/vehicles/air/AutoMovieArchetypeSpacecraft.ts#AutoMovieArchetypeSpacecraft.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the spacecraft dimensions through `AutoMovieCoreModelCompiler.draw` and passes only declared convex panels, boxes, struts, a joint, connections, sites, aluminium density and dimensions to `AutoMovieArchetype.compile`; the model compiler computes the geometry, placement, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble declaration rows from drawn dimensions and option data; the only compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement calculation.
