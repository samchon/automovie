# src/models/vehicles/rail/AutoMovieArchetypeRailCarriage.ts#AutoMovieArchetypeRailCarriage.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The producer returns an `IAutoMovieModelDeclaration` directly with the `seatHeight` draw band, body, door, seat, running-gear, window-bay repeat, slider joint, site, material and mass records; the model compiler draws `seatHeight` and computes placed geometry, repeated bays, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble declarative box, bar and window-bay rows and bind the seat-base height to `seatHeight`; no loft, sweep, boolean, mass sum, solver or placement routine runs in the producer.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeRailCarriage.create` declares the rail carriage with its repeated window bays, doors, seats and running gear; `railCarriageCases.ts` checks its public case promises with the shared model laws, and `passengerVehicleModels.test.ts` compiles and checks the 0.45 m unseeded seat height, the 17 to 19 inch drawn range, the preserved contacts and the seat-height refusals.

# src/models/vehicles/rail/AutoMovieArchetypeRailCarriage.ts#AutoMovieArchetypeRailCarriage.createPlatform

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The producer returns an `IAutoMovieModelDeclaration` directly with empty dimensions, declared platform boxes, sites and concrete density; the model compiler computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

It builds declaration rows from the published platform dimensions with no hidden loft, sweep, boolean, mass sum, solver or placement calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeRailCarriage.createPlatform` declares the station platform and its supplied walkable platform site; `passengerVehicleModels.test.ts` compiles and checks its concrete mass as 2400 kilograms per cubic metre over the published floor dimensions, and `barrierPlatformCases.ts` checks the platform beside the carriage with the shared model laws.
