# src/models/vehicles/land/AutoMovieArchetypeBicycle.ts#AutoMovieArchetypeBicycle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the bicycle dimensions through `AutoMovieCoreModelCompiler.draw` and passes only declared frame bars, wheels, saddle, handlebar, cranks, connections, joints, sites, material and mass to `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and articulation frames.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers return declaration rows and anchor data only; the compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeBicycle.create` builds the bicycle from its class, frame, wheel and drivetrain options; `archetypeFamilies.test.ts` checks its sound default, band extrema and out-of-band refusals under the shared model laws, while `bicycleCases.ts` and `roadVehicleModels.test.ts` check its frame, gearing and reach promises.

# src/models/vehicles/land/AutoMovieArchetypeBicycle.ts#AutoMovieArchetypeBicycle.vehicle

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The model compiler has already placed the bicycle's axles; this reader takes the finished model's compiled wheel-spin frames and dimensions and reports the motion vehicle law's wheelbase, rear axle offset, caster, lean and wheel ids without building any model geometry.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper only reads compiled affordance frames and declared dimensions with the genuine model compiler result, and shapes the returned sheet; it holds no hidden solver, search, loft, sweep, boolean, mass sum or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeBicycle.vehicle` reports the finished bicycle's two-wheel running gear, wheelbase, rear offset and chain gears; `roadVehicleModels.test.ts` checks the single-track axles, head-angle rake and the 34-by-17 chain and configured gears.

# src/models/vehicles/land/AutoMovieArchetypeCar.ts#AutoMovieArchetypeCar.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws class, model, tyre and drive choices and dimensions through `AutoMovieCoreModelCompiler.draw` and passes only declared shell, rear, wheel, door, seat and control parts, connections, joints, sites, mass and materials to `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble model option tables and declaration rows from the drawn dimensions and anchors; the compiler-owned calls are genuine model compiler `draw`, `derive` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeCar.create` draws the selected car class, read model, tyre and drive choices and compiles their body, wheel and cabin contacts; `archetypeFamilies.test.ts` checks its sound default, band extrema and refusals under the shared model laws, and `carCases.ts` plus `roadVehicleModels.test.ts` check the read models, steering, pedals and door openings.

# src/models/vehicles/land/AutoMovieArchetypeCar.ts#AutoMovieArchetypeCar.pedalPlane

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The SAE J1516 equation is declared as an own-dimension law and evaluated by `AutoMovieCoreModelCompiler.derive`; the model compiler computes the angle from the supplied seat height, and no geometry or fitting runs in the family.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper holds only the declared law and calls the genuine model compiler `derive` service; it has no solver, search, loft, sweep, boolean, mass sum or hidden calculation moved into another folder.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeCar.pedalPlane` returns the J1516 pedal-plane angle from seat height and refuses non-finite input; `roadVehicleModels.test.ts` checks that the pedal lies on this plane and `AutoMovieArchetypeCar.test.ts` checks the angle's fall with seat height and non-finite refusal.

# src/models/vehicles/land/AutoMovieArchetypeCar.ts#AutoMovieArchetypeCar.seatAft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The SAE J1516 class A reference line is declared as an own-dimension law and evaluated by `AutoMovieCoreModelCompiler.derive`; the model compiler computes the distance from the supplied seat height, and no geometry or fitting runs in the family.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper holds only the declared law and calls the genuine model compiler `derive` service; it has no solver, search, loft, sweep, boolean, mass sum or hidden calculation moved into another folder.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeCar.seatAft` returns the distance from the ball of foot to the seating reference at a seat height; `AutoMovieArchetypeCar.test.ts` checks it stays positive and falls as the seat rises and refuses a `NaN` height.

# src/models/vehicles/land/AutoMovieArchetypeCar.ts#AutoMovieArchetypeCar.vehicle

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The model compiler has already placed the car's steering pivots and wheels; this reader reports the finished model's wheelbase, track and wheel ids from its declared dimensions and compiled affordance frames, adding no geometry.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper only reads compiled affordance translations and dimensions and returns the vehicle sheet; it has no hidden solver, search, loft, sweep, boolean, mass sum or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeCar.vehicle` reports Ackermann steering, wheelbase, rear offset, track, lock and four road-wheel spins; `roadVehicleModels.test.ts` checks the steering ratio, lock, track and every wheel mapping for each car class.

# src/models/vehicles/land/AutoMovieArchetypeCarriage.ts#AutoMovieArchetypeCarriage.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the carriage's read model and dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared body, gear, wheel, joint, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, repeated spokes, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble cart forms, anchors and declaration rows; compiler-owned calls are genuine model compiler `draw`, `fits` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeCarriage.create` selects the carriage kind with its read brougham model and tack; `AutoMovieArchetypeCart.test.ts` verifies its parts, dimensions and affordances match `AutoMovieArchetypeCart.create` for the carriage kind, checks the shared model laws and refuses negative mass, while `cartModels.test.ts` checks the same kind's fixed figures, ranges and refusals.

# src/models/vehicles/land/AutoMovieArchetypeCart.ts#AutoMovieArchetypeCart.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory dispatches to each carrier's declaration, which draws dimensions and choices through `AutoMovieCoreModelCompiler.draw` and compiles only declared body, wheel, gear, joint, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, repeated spokes, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble model option tables, band choices and declaration rows; compiler-owned calls are genuine model compiler `draw`, `fits`, `derive` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeCart.create` dispatches each wheeled carrier kind and its read models, shaft and castor options; `archetypeFamilies.test.ts` exercises the family variants, `cartModels.test.ts` checks every model's fixed figures, ranges and refusals, and `cartCases.ts`, `cartClearance.test.ts`, `cartFloor.test.ts`, `chariotPoleCases.ts` and `chariotWheels.test.ts` check the carrier-specific geometry promises.

# src/models/vehicles/land/AutoMovieArchetypeCart.ts#AutoMovieArchetypeCart.towed

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The model compiler has already placed the cart's coupling, axles and wheels; this reader uses the core compiled-model axle reader to report the finished model's coupling site, axle positions, lock travel and wheel ids, adding no geometry.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper only reads compiled affordances and calls the genuine `AutoMovieCoreCompiledModel.axle` service; it turns missing or skewed contacts into refusal records and holds no hidden solver, search, loft, sweep, boolean, mass sum or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeCart.towed` reports a drawn cart's coupling, axle, lock and wheel sheet and refuses a pushed kind or skewed axle; `towedCart.test.ts` checks the two-wheeled trailer and wagon axles, the pushed-kind refusals and the reposed wagon's shared transverse-axle refusal.

# src/models/vehicles/land/AutoMovieArchetypeChariot.ts#AutoMovieArchetypeChariot.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the chariot's dimensions and choices through `AutoMovieCoreModelCompiler.draw` and compiles only declared floor, siding, pole, wheel, joint, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, repeated spokes, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble cart forms, pole anchors and declaration rows; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeChariot.create` selects the chariot kind and its read Carter model; `AutoMovieArchetypeCart.test.ts` checks its generated parts, dimensions and affordances match the cart kind, checks the shared model laws and refuses negative mass, while `chariotPoleCases.ts` and `chariotWheels.test.ts` check the same kind's pole and wheel promises.

# src/models/vehicles/land/AutoMovieArchetypeDragged.ts#AutoMovieArchetypeDragged.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the kind's dimensions through `AutoMovieCoreModelCompiler.draw` with fixed construction bands and compiles only declared share, frame, tine, log, runner, joint, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry and mass.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble band options and declaration rows from the drawn dimensions; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeDragged.create` draws the selected dragged load's frame, tines, log and runners; `draggedCases.ts` checks the public load cases for their frame geometry, contact sites and refused invalid figures, including the shared model checks applied by `listArchetypeCases.test.ts`.

# src/models/vehicles/land/AutoMovieArchetypeHorseCart.ts#AutoMovieArchetypeHorseCart.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the cart's model, shafts and dimensions through `AutoMovieCoreModelCompiler.draw`, settles the shaft-dependent clearance with a declared own-dimension law, and compiles only declared body, shaft, joint, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble cart forms, anchors and declaration rows; compiler-owned calls are genuine model compiler `draw`, `fits`, `derive` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeHorseCart.create` builds the horse cart and its read shafts and clearance; `AutoMovieArchetypeCart.test.ts` checks its parts, dimensions, affordances and shared model laws against the cart kind and refuses negative mass, while `cartClearance.test.ts` checks the shaft reach and horse-gap promises for the same cart kind.

# src/models/vehicles/land/AutoMovieArchetypeLimber.ts#AutoMovieArchetypeLimber.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the limber's dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared frame, chest, pole, pintle, wheel, joint, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble cart forms, anchors and declaration rows; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeLimber.create` builds the two-wheeled limber with its chest, seat, pintle and pole; `AutoMovieArchetypeCart.test.ts` checks the wrapper's parts, dimensions, affordances and shared model laws against the cart kind and refuses negative mass, while `cartModels.test.ts` checks the limber kind's free and fixed figures.

# src/models/vehicles/land/AutoMovieArchetypeMotorcycle.ts#AutoMovieArchetypeMotorcycle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the kind, read model and dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared wheel, fork, handlebar, peg, seat, body, floorboard, shield, joint, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble model option tables and declaration rows from the drawn dimensions; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeMotorcycle.create` draws the motorcycle or scooter model and builds its wheels, seat, pegs and controls; `archetypeFamilies.test.ts` checks its sound default, band extrema and refusals under the shared model laws, and `motorcycleCases.ts` plus `roadVehicleModels.test.ts` check the seating, model builds and tyre refusal.

# src/models/vehicles/land/AutoMovieArchetypeMotorcycle.ts#AutoMovieArchetypeMotorcycle.vehicle

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The model compiler has already compiled the machine's dimensions; this reader reports the finished model's declared wheelbase, rear offset, lean and empty articulated wheel list for the vehicle law without building geometry.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper only reads the compiled model's declared dimensions and shapes the returned vehicle sheet; it has no hidden solver, search, loft, sweep, boolean, mass sum or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeMotorcycle.vehicle` reports the finished machine's two-wheel sheet with wheelbase, centred rear offset, lean and no fork caster; `roadVehicleModels.test.ts` checks those fields for the motorcycle and scooter forms.

# src/models/vehicles/land/AutoMovieArchetypePram.ts#AutoMovieArchetypePram.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the pram dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared wheel, bassinet, push-rod, bar, connection, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble declaration rows from the drawn dimensions and fixed construction data; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypePram.create` draws the pram's wheels, bassinet, push rod and bar; `archetypeFamilies.test.ts` checks its sound default, band extrema and refusals under the shared model laws, and `pramCases.ts` plus `structureModels.test.ts` check the wheel width, bar and bed placement promises.

# src/models/vehicles/land/AutoMovieArchetypeRickshaw.ts#AutoMovieArchetypeRickshaw.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the rickshaw's read model and dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared floor, seat, backrest, shaft, wheel, spoke, joint, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, repeated spokes, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble cart forms, anchors and declaration rows; compiler-owned calls are genuine model compiler `draw`, `fits` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeRickshaw.create` builds the runner-drawn rickshaw and its read Edo and Powerhouse models; `AutoMovieArchetypeCart.test.ts` checks the wrapper's parts, dimensions, affordances and shared model laws against the cart kind and refuses negative mass, while `cartModels.test.ts` checks the rickshaw kind's fixed figures, model refusals and ranges.

# src/models/vehicles/land/AutoMovieArchetypeShoppingTrolley.ts#AutoMovieArchetypeShoppingTrolley.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the trolley's dimensions and castor choice through `AutoMovieCoreModelCompiler.draw` and compiles only declared basket, chassis, castor, upright, arm, handle, connection, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry and mass.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble cart forms, anchors and declaration rows; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeShoppingTrolley.create` builds the four-castor shopping trolley with its back bar and basket floor; `AutoMovieArchetypeCart.test.ts` checks its parts, dimensions, affordances and shared model laws against the trolley kind and refuses negative mass, while `cartModels.test.ts` checks the trolley kind's castor and model options and refusals.

# src/models/vehicles/land/AutoMovieArchetypeTransitBus.ts#AutoMovieArchetypeTransitBus.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the aisle width through `AutoMovieCoreModelCompiler.draw` and compiles only declared body, window-bay repeat, door, seat, bar, joint, site and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, repeated bays, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble fixed recipe declaration rows and repeat rows; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeTransitBus.create` builds the transit bus's floor aisle, doors, poles, seats and deck strips; `passengerVehicleModels.test.ts` checks the bus mass, aisle band, door operation, pole clearances, seats and deck strips, and `transitBusCases.ts` checks its public case promises with the shared model laws.

# src/models/vehicles/land/AutoMovieArchetypeWagon.ts#AutoMovieArchetypeWagon.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the wagon's dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared bed, board, gear, wheel, spoke, joint, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, repeated spokes, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble cart forms, anchors and declaration rows; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeWagon.create` builds the four-wheeled wagon with its bed, turning front axle and pole; `AutoMovieArchetypeCart.test.ts` checks its parts, dimensions, affordances and shared model laws against the wagon kind and refuses negative mass, while `cartCases.ts`, `cartFloor.test.ts` and `cartModels.test.ts` check the Army wagon figures, grounded wheels and free dimensions.

# src/models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createHub

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory compiles the stock hub through the shared wheel-service declaration helper, which draws the fixed scenic mass band with `AutoMovieCoreModelCompiler.draw` and passes only declared carrier, flange, pilot, connections, sites and mass to `AutoMovieArchetype.compile`; the model compiler computes the geometry, placement and mass.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper holds only declaration rows and stock dimension data and calls the genuine model compiler draw and compile services; no hidden solver, search, loft, sweep, boolean, mass sum or placement routine remains.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeWheelService.createHub` builds the stock wheel hub with an axle seat, outward pilot face and underside lift point; `AutoMovieArchetypeWheelService.test.ts` checks its default id, mount and pilot positions and axes, the underside lift direction, and that the pilot runs out of the flange's face concentric with the mount to the fastener mount at its end.

# src/models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createWheel

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory compiles the stock wheel through the shared wheel-service declaration helper, which draws the fixed scenic mass band with `AutoMovieCoreModelCompiler.draw` and passes only declared tyre and rim ring shapes, connections, sites and mass to `AutoMovieArchetype.compile`; the model compiler computes the geometry, placement and mass.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper holds only declaration rows and stock dimension data and calls the genuine model compiler draw and compile services; no hidden solver, search, loft, sweep, boolean, mass sum or placement routine remains.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeWheelService.createWheel` builds the upright detachable wheel resting on its tyre with a hub-mating bore and mirrored outward grips; `AutoMovieArchetypeWheelService.test.ts` checks the floor touch, matching mount frame and opposed grip orientations.

# src/models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createFastener

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory compiles the stock fastener through the shared wheel-service declaration helper, which draws the fixed scenic mass band with `AutoMovieCoreModelCompiler.draw` and passes only declared stem and hex head parts, connection, joint, sites and mass to `AutoMovieArchetype.compile`; the model compiler computes the geometry, placement and mass.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper holds only declaration rows and stock dimension data and calls the genuine model compiler draw and compile services; no hidden solver, search, loft, sweep, boolean, mass sum or placement routine remains.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeWheelService.createFastener` builds the stem and hex head turning together on the hub axle; `AutoMovieArchetypeWheelService.test.ts` checks the mount and drive faces, the crank joint's travel, the turned head and carried drive rotation, and the stationary mount.

# src/models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createWrench

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory compiles the stock wrench through the shared wheel-service declaration helper, which draws the fixed scenic mass band with `AutoMovieCoreModelCompiler.draw` and passes only declared socket, extension, bar, connections, joints, sites and mass to `AutoMovieArchetype.compile`; the model compiler computes the geometry, placement and mass.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper uses stock dimension data to build declaration rows and calls the genuine model compiler draw and compile services; it holds no hidden solver, search, loft, sweep, boolean, mass sum or renamed internal calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeWheelService.createWrench` builds the socket wrench with its drive recess at the origin and a grip on the side-projecting bar; `AutoMovieArchetypeWheelService.test.ts` checks the drive and grip frames, that the grip's aperture is the bar's width, and that the bar rises from the extension's end with the grip on it.

# src/models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createJack

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory compiles the stock jack through the shared wheel-service declaration helper, which draws the fixed scenic mass band with `AutoMovieCoreModelCompiler.draw` and passes only declared housing, guide, rack, saddle, crank, joints, sites and mass to `AutoMovieArchetype.compile`; the model compiler computes the geometry, placement, articulation and mass.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper uses stock dimension data to build declaration rows and calls the genuine model compiler draw and compile services; it holds no hidden solver, search, loft, sweep, boolean, mass sum or renamed internal calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeWheelService.createJack` builds the rack jack whose saddle starts level with the hub underside and rises through its crank-driven lift; `AutoMovieArchetypeWheelService.test.ts` checks the rest saddle height, the 0.08 m rise after a full turn and the turn-limit refusal.

# src/models/vehicles/land/AutoMovieArchetypeWheelbarrow.ts#AutoMovieArchetypeWheelbarrow.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the wheelbarrow dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared tray, wheel, shaft, grip, leg, connection, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble cart forms, anchors and declaration rows; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeWheelbarrow.create` builds the wheelbarrow's tray, front wheel, legs and two push handles; `AutoMovieArchetypeCart.test.ts` checks its parts, dimensions, affordances and shared model laws against the wheelbarrow kind and refuses negative mass, while `cartCases.ts` checks the Matador wheelbarrow grip spacing, handle height and tray promises.

# src/models/vehicles/land/AutoMovieArchetypeWheelchair.ts#AutoMovieArchetypeWheelchair.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the kind, read model and dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared seat, back, arm, frame, footplate, wheel, spoke, caster, fork, joint, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble model option tables and declaration rows from the drawn dimensions; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeWheelchair.create` draws the selected manual chair model and builds its seat, back, armrests, footplates, handrims and wheels; `wheelchairCases.ts` checks the read model's seat, height, arm and wheel figures, `waterCraftModels.test.ts` checks the seated body and handrim presence, and `AutoMovieArchetypeWheelchair.test.ts` checks the ranges and refusals.

# src/models/vehicles/land/AutoMovieArchetypeWheelchair.ts#AutoMovieArchetypeWheelchair.ranges

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function reads the published wheelchair sheet row and returns its stated range as model band records for the model compiler to use when drawing dimensions; it computes no geometry, placement or mass.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper only converts published sheet figures into band data and finds the named model row; it holds no hidden solver, search, loft, sweep, boolean, mass sum or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeWheelchair.ranges` returns the footrest and optional overall-length bands of a named chair model; `AutoMovieArchetypeWheelchair.test.ts` checks both kinds' foot-drop bands are positive ordered ranges and refuses a negative foot-drop value through the public factory.

# src/models/vehicles/land/AutoMovieArchetypeWheelchair.ts#AutoMovieArchetypeWheelchair.vehicle

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The model compiler has already placed the chair's rear wheel spin frames; this reader reports the finished model's rear axle offset, wheel radius and wheel ids from the compiled affordance and declared dimension, adding no geometry.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper only reads a compiled affordance translation and declared dimension and shapes the returned vehicle sheet; it holds no hidden solver, search, loft, sweep, boolean, mass sum or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeWheelchair.vehicle` reports the differential running gear's rear offset and two rear wheel spins with the tyre radius; `AutoMovieArchetypeWheelchair.test.ts` checks the exact sheet and radius and verifies a transport chair carries no handrim while a self-propelled one does.
