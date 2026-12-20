# src/models/vehicles/air/AutoMovieArchetypeAircraft.ts#AutoMovieArchetypeAircraft.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

`AutoMovieArchetypeAircraft.create` forwards to `createAircraft(params, seed)`, returning an `IAutoMovieModelDeclaration` directly with `AIRCRAFT_BANDS`, positive `limits` for authored airframe proportions and dimensions, a `chord` law dividing `wingArea` by `span`, declared convex hulls, boxes, struts, the `propeller` crank joint, connections, material and mass; the model compiler resolves all draws, geometry, mass properties and joint frames.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

`createAircraft` and its helpers (`declareBoxes`, `declareBars`, `fuselageStation`) emit plain declaration nodes and arithmetic expressions over named dimensions only; no local draw, derive, compilation, loft, sweep, boolean, mass sum, solver or placement routine remains.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`AutoMovieArchetypeAircraft.create` declares the Cessna 172S-class high-wing aircraft with its length, span, height, wing area, derived chord, mass and endlessly turning propeller; `aircraftCases.ts` checks wing chord, propeller hub height, propeller axis and zero-wing-thickness refusal, and `animalAndAircraftModels.test.ts` checks compiled dimensions, wing span and chord extents, propeller hub placement and continuous propeller articulation.

# src/models/vehicles/air/AutoMovieArchetypeHelicopter.ts#AutoMovieArchetypeHelicopter.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

`AutoMovieArchetypeHelicopter.create` forwards to `createHelicopter(params, seed)`, returning an `IAutoMovieModelDeclaration` directly with `HELICOPTER_BANDS`, positive `limits` for authored airframe proportions and dimensions, declared convex hulls, boxes, struts, the `mainRotor` and `tailRotor` crank joints, connections, material and mass; the model compiler computes all draws, placed geometry, mass properties and joint frames.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

`createHelicopter` and its helpers (`declareBoxes`, `declareBars`, `fuselageStation`) emit plain declaration nodes and arithmetic expressions over named dimensions only; no local draw, derive, compilation, solver, search, loft, sweep, boolean, mass sum or placement routine remains.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`AutoMovieArchetypeHelicopter.create` declares the R44 II-class helicopter with its length, width, height, main and tail rotors and mass; `helicopterCases.ts` checks rotor hub height, rotor crank axes and zero-skid-radius refusal, and `animalAndAircraftModels.test.ts` checks compiled dimensions, rotor hub placement, main and tail blade spans and continuous rotor articulation.

# src/models/vehicles/air/AutoMovieArchetypeSpacecraft.ts#AutoMovieArchetypeSpacecraft.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

`AutoMovieArchetypeSpacecraft.create` forwards to `createSpacecraftArchetype(params, seed)`, returning an `IAutoMovieModelDeclaration` directly with `SPACECRAFT_BANDS`, declared convex nose panels, cabin boxes, handrail and grip bars, the `boardingHatch` hinge joint, connections, sites and aluminium `density` in `physics`; the model compiler computes all draws, geometry, placement, mass properties and contact frames.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

`createSpacecraftArchetype` and its helpers (`declareBoxes`, `declareBars`) emit plain declaration nodes and arithmetic expressions over named dimensions only; no local draw, derive, compilation, loft, sweep, boolean, mass sum, solver or placement routine remains.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`AutoMovieArchetypeSpacecraft.create` declares the tapered cabin, rear boarding hatch, walkway, crew station and starboard handrails; `spacecraftCases.ts` checks boarding opening station, walkway flushness, threshold height and crew-to-console placement, and `structureModels.test.ts` checks the hatch hinge, cabin taper, 90-degree hatch swing, seed replay and variation, and narrow-hatch refusal.
