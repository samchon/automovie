# src/models/vehicles/rail/AutoMovieArchetypeRailCarriage.ts#AutoMovieArchetypeRailCarriage.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the seat-height dimension through `AutoMovieCoreModelCompiler.draw` and compiles only declared body, door, seat, running-gear, repeat, joint, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, repeated bays, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble fixed recipe declaration rows and option data; the compiler-owned calls are genuine model compiler `draw` and `compile` services, and no hidden loft, sweep, boolean, mass sum, solver or placement routine remains.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeRailCarriage.create` builds the rail carriage with its repeated window bays, doors, seats and running gear; `railCarriageCases.ts` checks its public case promises with the shared model laws, and `passengerVehicleModels.test.ts` checks the 0.45 m unseeded seat height, the 17 to 19 inch drawn range, the preserved contacts and the seat-height refusals.

# src/models/vehicles/rail/AutoMovieArchetypeRailCarriage.ts#AutoMovieArchetypeRailCarriage.createPlatform

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws an empty dimension set through `AutoMovieCoreModelCompiler.draw` and compiles only declared platform boxes, sites and concrete density through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers only build declaration rows from the published platform dimensions; the compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeRailCarriage.createPlatform` builds the station platform and its supplied walkable platform site; `passengerVehicleModels.test.ts` checks its concrete mass as 2400 kilograms per cubic metre over the published floor dimensions, and `barrierPlatformCases.ts` checks the platform beside the carriage with the shared model laws.
