# src/models/vehicles/land/AutoMovieArchetypeBicycle.ts#AutoMovieArchetypeBicycle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the bicycle dimensions through `AutoMovieCoreModelCompiler.draw` and passes only declared frame bars, wheels, saddle, handlebar, cranks, connections, joints, sites, material and mass to `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and articulation frames.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers return declaration rows and anchor data only; the compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

# src/models/vehicles/land/AutoMovieArchetypeBicycle.ts#AutoMovieArchetypeBicycle.vehicle

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The model compiler has already placed the bicycle's axles; this reader takes the finished model's compiled wheel-spin frames and dimensions and reports the motion vehicle law's wheelbase, rear axle offset, caster, lean and wheel ids without building any model geometry.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper only reads compiled affordance frames and declared dimensions with the genuine model compiler result, and shapes the returned sheet; it holds no hidden solver, search, loft, sweep, boolean, mass sum or placement routine.

# src/models/vehicles/land/AutoMovieArchetypeCar.ts#AutoMovieArchetypeCar.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws class, model, tyre and drive choices and dimensions through `AutoMovieCoreModelCompiler.draw` and passes only declared shell, rear, wheel, door, seat and control parts, connections, joints, sites, mass and materials to `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble model option tables and declaration rows from the drawn dimensions and anchors; the compiler-owned calls are genuine model compiler `draw`, `derive` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

# src/models/vehicles/land/AutoMovieArchetypeCar.ts#AutoMovieArchetypeCar.pedalPlane

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The SAE J1516 equation is declared as an own-dimension law and evaluated by `AutoMovieCoreModelCompiler.derive`; the model compiler computes the angle from the supplied seat height, and no geometry or fitting runs in the family.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper holds only the declared law and calls the genuine model compiler `derive` service; it has no solver, search, loft, sweep, boolean, mass sum or hidden calculation moved into another folder.

# src/models/vehicles/land/AutoMovieArchetypeCar.ts#AutoMovieArchetypeCar.seatAft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The SAE J1516 class A reference line is declared as an own-dimension law and evaluated by `AutoMovieCoreModelCompiler.derive`; the model compiler computes the distance from the supplied seat height, and no geometry or fitting runs in the family.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper holds only the declared law and calls the genuine model compiler `derive` service; it has no solver, search, loft, sweep, boolean, mass sum or hidden calculation moved into another folder.

# src/models/vehicles/land/AutoMovieArchetypeCar.ts#AutoMovieArchetypeCar.vehicle

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The model compiler has already placed the car's steering pivots and wheels; this reader reports the finished model's wheelbase, track and wheel ids from its declared dimensions and compiled affordance frames, adding no geometry.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper only reads compiled affordance translations and dimensions and returns the vehicle sheet; it has no hidden solver, search, loft, sweep, boolean, mass sum or placement routine.

# src/models/vehicles/land/AutoMovieArchetypeCarriage.ts#AutoMovieArchetypeCarriage.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the carriage's read model and dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared body, gear, wheel, joint, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, repeated spokes, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble cart forms, anchors and declaration rows; compiler-owned calls are genuine model compiler `draw`, `fits` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

# src/models/vehicles/land/AutoMovieArchetypeCart.ts#AutoMovieArchetypeCart.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory dispatches to each carrier's declaration, which draws dimensions and choices through `AutoMovieCoreModelCompiler.draw` and compiles only declared body, wheel, gear, joint, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, repeated spokes, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble model option tables, band choices and declaration rows; compiler-owned calls are genuine model compiler `draw`, `fits`, `derive` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

# src/models/vehicles/land/AutoMovieArchetypeCart.ts#AutoMovieArchetypeCart.towed

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The model compiler has already placed the cart's coupling, axles and wheels; this reader uses the core compiled-model axle reader to report the finished model's coupling site, axle positions, lock travel and wheel ids, adding no geometry.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper only reads compiled affordances and calls the genuine `AutoMovieCoreCompiledModel.axle` service; it turns missing or skewed contacts into refusal records and holds no hidden solver, search, loft, sweep, boolean, mass sum or placement routine.

# src/models/vehicles/land/AutoMovieArchetypeChariot.ts#AutoMovieArchetypeChariot.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the chariot's dimensions and choices through `AutoMovieCoreModelCompiler.draw` and compiles only declared floor, siding, pole, wheel, joint, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, repeated spokes, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble cart forms, pole anchors and declaration rows; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

# src/models/vehicles/land/AutoMovieArchetypeDragged.ts#AutoMovieArchetypeDragged.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the kind's dimensions through `AutoMovieCoreModelCompiler.draw` with fixed construction bands and compiles only declared share, frame, tine, log, runner, joint, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry and mass.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble band options and declaration rows from the drawn dimensions; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

# src/models/vehicles/land/AutoMovieArchetypeHorseCart.ts#AutoMovieArchetypeHorseCart.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the cart's model, shafts and dimensions through `AutoMovieCoreModelCompiler.draw`, settles the shaft-dependent clearance with a declared own-dimension law, and compiles only declared body, shaft, joint, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble cart forms, anchors and declaration rows; compiler-owned calls are genuine model compiler `draw`, `fits`, `derive` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

# src/models/vehicles/land/AutoMovieArchetypeLimber.ts#AutoMovieArchetypeLimber.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the limber's dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared frame, chest, pole, pintle, wheel, joint, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble cart forms, anchors and declaration rows; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

# src/models/vehicles/land/AutoMovieArchetypeMotorcycle.ts#AutoMovieArchetypeMotorcycle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the kind, read model and dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared wheel, fork, handlebar, peg, seat, body, floorboard, shield, joint, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble model option tables and declaration rows from the drawn dimensions; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

# src/models/vehicles/land/AutoMovieArchetypeMotorcycle.ts#AutoMovieArchetypeMotorcycle.vehicle

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The model compiler has already compiled the machine's dimensions; this reader reports the finished model's declared wheelbase, rear offset, lean and empty articulated wheel list for the vehicle law without building geometry.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper only reads the compiled model's declared dimensions and shapes the returned vehicle sheet; it has no hidden solver, search, loft, sweep, boolean, mass sum or placement routine.

# src/models/vehicles/land/AutoMovieArchetypePram.ts#AutoMovieArchetypePram.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the pram dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared wheel, bassinet, push-rod, bar, connection, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble declaration rows from the drawn dimensions and fixed construction data; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

# src/models/vehicles/land/AutoMovieArchetypeRickshaw.ts#AutoMovieArchetypeRickshaw.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the rickshaw's read model and dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared floor, seat, backrest, shaft, wheel, spoke, joint, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, repeated spokes, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble cart forms, anchors and declaration rows; compiler-owned calls are genuine model compiler `draw`, `fits` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

# src/models/vehicles/land/AutoMovieArchetypeShoppingTrolley.ts#AutoMovieArchetypeShoppingTrolley.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the trolley's dimensions and castor choice through `AutoMovieCoreModelCompiler.draw` and compiles only declared basket, chassis, castor, upright, arm, handle, connection, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry and mass.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble cart forms, anchors and declaration rows; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

# src/models/vehicles/land/AutoMovieArchetypeTransitBus.ts#AutoMovieArchetypeTransitBus.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the aisle width through `AutoMovieCoreModelCompiler.draw` and compiles only declared body, window-bay repeat, door, seat, bar, joint, site and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, repeated bays, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble fixed recipe declaration rows and repeat rows; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

# src/models/vehicles/land/AutoMovieArchetypeWagon.ts#AutoMovieArchetypeWagon.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the wagon's dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared bed, board, gear, wheel, spoke, joint, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, repeated spokes, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble cart forms, anchors and declaration rows; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

# src/models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createHub

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory compiles the stock hub through the shared wheel-service declaration helper, which draws the fixed scenic mass band with `AutoMovieCoreModelCompiler.draw` and passes only declared carrier, flange, pilot, connections, sites and mass to `AutoMovieArchetype.compile`; the model compiler computes the geometry, placement and mass.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper holds only declaration rows and stock dimension data and calls the genuine model compiler draw and compile services; no hidden solver, search, loft, sweep, boolean, mass sum or placement routine remains.

# src/models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createWheel

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory compiles the stock wheel through the shared wheel-service declaration helper, which draws the fixed scenic mass band with `AutoMovieCoreModelCompiler.draw` and passes only declared tyre and rim ring shapes, connections, sites and mass to `AutoMovieArchetype.compile`; the model compiler computes the geometry, placement and mass.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper holds only declaration rows and stock dimension data and calls the genuine model compiler draw and compile services; no hidden solver, search, loft, sweep, boolean, mass sum or placement routine remains.

# src/models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createFastener

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory compiles the stock fastener through the shared wheel-service declaration helper, which draws the fixed scenic mass band with `AutoMovieCoreModelCompiler.draw` and passes only declared stem and hex head parts, connection, joint, sites and mass to `AutoMovieArchetype.compile`; the model compiler computes the geometry, placement and mass.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper holds only declaration rows and stock dimension data and calls the genuine model compiler draw and compile services; no hidden solver, search, loft, sweep, boolean, mass sum or placement routine remains.

# src/models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createWrench

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory compiles the stock wrench through the shared wheel-service declaration helper, which draws the fixed scenic mass band with `AutoMovieCoreModelCompiler.draw` and passes only declared socket, extension, bar, connections, joints, sites and mass to `AutoMovieArchetype.compile`; the model compiler computes the geometry, placement and mass.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper uses stock dimension data to build declaration rows and calls the genuine model compiler draw and compile services; it holds no hidden solver, search, loft, sweep, boolean, mass sum or renamed internal calculation.

# src/models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createJack

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory compiles the stock jack through the shared wheel-service declaration helper, which draws the fixed scenic mass band with `AutoMovieCoreModelCompiler.draw` and passes only declared housing, guide, rack, saddle, crank, joints, sites and mass to `AutoMovieArchetype.compile`; the model compiler computes the geometry, placement, articulation and mass.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper uses stock dimension data to build declaration rows and calls the genuine model compiler draw and compile services; it holds no hidden solver, search, loft, sweep, boolean, mass sum or renamed internal calculation.

# src/models/vehicles/land/AutoMovieArchetypeWheelbarrow.ts#AutoMovieArchetypeWheelbarrow.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the wheelbarrow dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared tray, wheel, shaft, grip, leg, connection, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble cart forms, anchors and declaration rows; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

# src/models/vehicles/land/AutoMovieArchetypeWheelchair.ts#AutoMovieArchetypeWheelchair.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The factory draws the kind, read model and dimensions through `AutoMovieCoreModelCompiler.draw` and compiles only declared seat, back, arm, frame, footplate, wheel, spoke, caster, fork, joint, site, material and mass records through `AutoMovieArchetype.compile`; the model compiler computes the placed geometry, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble model option tables and declaration rows from the drawn dimensions; compiler-owned calls are genuine model compiler `draw` and `compile` services, with no hidden loft, sweep, boolean, mass sum, solver or placement routine.

# src/models/vehicles/land/AutoMovieArchetypeWheelchair.ts#AutoMovieArchetypeWheelchair.ranges

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function reads the published wheelchair sheet row and returns its stated range as model band records for the model compiler to use when drawing dimensions; it computes no geometry, placement or mass.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper only converts published sheet figures into band data and finds the named model row; it holds no hidden solver, search, loft, sweep, boolean, mass sum or placement routine.

# src/models/vehicles/land/AutoMovieArchetypeWheelchair.ts#AutoMovieArchetypeWheelchair.vehicle

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The model compiler has already placed the chair's rear wheel spin frames; this reader reports the finished model's rear axle offset, wheel radius and wheel ids from the compiled affordance and declared dimension, adding no geometry.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper only reads a compiled affordance translation and declared dimension and shapes the returned vehicle sheet; it holds no hidden solver, search, loft, sweep, boolean, mass sum or placement routine.
