# src/models/vehicles/land/AutoMovieArchetypeBicycle.ts#AutoMovieArchetypeBicycle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The declaration connects the two wheel spins, head angle, chain and crank to one frame. The SDK resolves stem selection, fork position and single-track running gear.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Frame bars reference their endpoints. The producer states the chainring and sprocket pairs and leaves axle offsets and caster to the compiler.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

bicycleCases.ts compares frame reach with the saddle and crank. roadVehicleModels.test.ts checks the fork offset, level axles, wheelbase over 24 seeds and both supplied and standard gearing.

# src/models/vehicles/land/AutoMovieArchetypeCar.ts#AutoMovieArchetypeCar.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Each vehicle class offers manufacturer rows and compatible tyres. The author supplies missing installation measurements, including the seat setback and pedal plane. The SDK resolves the selected cabin, doors, suspension and Ackermann running gear.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The four spins name their carriers. The front pivots define the track, and each front wheel follows the column. The model compiler resolves those relationships and publishes the poses.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

AutoMovieArchetypeCar.test.ts checks independent seat and pedal measurements and invalid inputs. AutoMovieArchetypeUnits.test.ts measures two installed tyre sizes. roadVehicleModels.test.ts covers steering, door openings and isolation of published data.

# src/models/vehicles/land/AutoMovieArchetypeCarriage.ts#AutoMovieArchetypeCarriage.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The producer fixes the cart kind for its brougham body and hitch. The supplied location, measurements and seed belong to the same declaration as the selected cart.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `createCarriageArchetype` emits the enclosed brougham body, box seat, side door hinges, steering front axle and drawbar pitch declarations directly without solving steering geometry, wheel spins or contact frames locally.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeCarriage.create` selects the carriage kind with its read brougham model and tack. `AutoMovieArchetypeCart.test.ts` verifies its parts, dimensions and affordances match `AutoMovieArchetypeCart.create` for the carriage kind, checks the shared model laws and refuses negative mass, while `cartModels.test.ts` checks the same kind's fixed figures, ranges and refusals.

# src/models/vehicles/land/AutoMovieArchetypeCart.ts#AutoMovieArchetypeCart.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The chosen cart profile declares its measured figures, missing installation dimensions, wheel spins, coupling and any turning axle. Pushed carriers omit the towing declaration.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The SDK selects a compatible row and resolves the shaft, wheel and axle anchors. The producer supplies the measured clearances and references their dimensions throughout the model.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

cartModels.test.ts checks complete rows and refusals. towedCart.test.ts checks two-wheel coupling, wagon steering, a missing spin and a skewed axle. cartClearance.test.ts and cartFloor.test.ts exercise the physical clearances and load floor.

# src/models/vehicles/land/AutoMovieArchetypeCart.ts#AutoMovieArchetypeCart.harnessLines

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Function `AutoMovieArchetypeCart.harnessLines` delegates to `cartHarnessLines(traceRadius)` to declare the four horse-to-cart strap descriptors (`trace-left`, `trace-right`, `line-left`, `line-right`) naming horse and cart contact sites, trace radius and the cited 14-foot driving-line length for the compiler to route between compiled models.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `cartHarnessLines` constructs a four-element literal array using the caller's `traceRadius`, `(3 / 8) * AutoMovieArchetypeUnits.INCH` and `CART_LINE_LENGTH`; it computes no tension, sag, site pose or clearance.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The `AutoMovieArchetypeCart.harnessLines` function is tested directly in `AutoMovieArchetypeCart.test.ts`, which checks the four returned strap descriptors, fresh array creation, trace radius propagation, 3/4 in driving-line radius and 14 ft length, and then compiles harnessed horses (`harness` and `both`), horse carts (`multiUse` and `dennettGig`) and a carriage through `AutoMovieCompiler` to verify every named site exists, pairs mirror across `X = 0`, traces and driving lines run monotonically front-to-back within 14 ft, grip apertures and aiming directions match, spin sampling causes zero re-reads, and `draftHeight`/`girth` edits move the single-tree trace sites independently of `mass`.

# src/models/vehicles/land/AutoMovieArchetypeChariot.ts#AutoMovieArchetypeChariot.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The producer fixes the cart kind for its standing floor, pole and paired wheels. The supplied location, measurements and seed belong to the same declaration as the selected cart.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `createChariotArchetype` binds the Carter chariot figures, standing floor, front siding rim, angled pole and wheel spin joints into an `IAutoMovieModelDeclaration` and leaves pole angle resolution and wheel poses to the model compiler.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeChariot.create` selects the chariot kind and its read Carter model. `AutoMovieArchetypeCart.test.ts` checks its generated parts, dimensions and affordances match the cart kind, checks the shared model laws and refuses negative mass, while `chariotPoleCases.ts` and `chariotWheels.test.ts` check the same kind's pole and wheel promises.

# src/models/vehicles/land/AutoMovieArchetypeDragged.ts#AutoMovieArchetypeDragged.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The dragged-implement factory `AutoMovieArchetypeDragged.create` delegates to `createDraggedArchetype` and returns an `IAutoMovieModelDeclaration` containing `DRAGGED_UNITS`, positive dimension limits, kind choices and the declared share, frame, tine, log, runner, site and wood-mass records for the model compiler to draw and compile.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `createDraggedArchetype` emits only plain box, bar, connection, site and mass declaration records from the supplied implement parameters, leaving validation, geometry construction, placement and inertia to the model compiler without any hidden loft, sweep, boolean, mass sum or solver routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeDragged.create` draws the selected dragged load's frame, tines, log and runners; `draggedCases.ts` checks the public load cases for their frame geometry, contact sites and refused invalid figures, including the shared model checks applied by `listArchetypeCases.test.ts`.

# src/models/vehicles/land/AutoMovieArchetypeHorseCart.ts#AutoMovieArchetypeHorseCart.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The producer fixes the cart kind for its horse shafts and harness clearance. The supplied location, measurements and seed belong to the same declaration as the selected cart.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `createHorseCartArchetype` declares the single-horse cart's shaft choices, single-tree trace sites, driving-line grips, footboard and wheel spins directly as AST data without computing horse clearances or axle poses locally.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeHorseCart.create` builds the horse cart and its read shafts and clearance. `AutoMovieArchetypeCart.test.ts` checks its parts, dimensions, affordances and shared model laws against the cart kind and refuses negative mass, while `cartClearance.test.ts` checks the shaft reach and horse-gap promises for the same cart kind.

# src/models/vehicles/land/AutoMovieArchetypeLimber.ts#AutoMovieArchetypeLimber.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The producer fixes the cart kind for its chest, pintle and pole. The supplied location, measurements and seed belong to the same declaration as the selected cart.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `createLimberArchetype` emits the Ordnance Manual limber frame, hinged ammunition-chest lid, rear pintle hook, pole coupling and paired wheel spins as plain declaration nodes, leaving geometry and mass evaluation to the model compiler.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeLimber.create` builds the two-wheeled limber with its chest, seat, pintle and pole. `AutoMovieArchetypeCart.test.ts` checks the wrapper's parts, dimensions, affordances and shared model laws against the cart kind and refuses negative mass, while `cartModels.test.ts` checks the limber kind's free and fixed figures.

# src/models/vehicles/land/AutoMovieArchetypeMotorcycle.ts#AutoMovieArchetypeMotorcycle.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The declaration selects a motorcycle or scooter profile with its tyre options, grip positions and foot supports. The SDK resolves wheel placement and running gear from the spins.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Frame members meet at declared anchors. The fork and swing arms straddle the tyres. An articulated fork needs a named joint, while a measured rest angle alone supplies no joint.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

roadVehicleModels.test.ts checks body and fork clearances, handlebar connections, foot supports, tyre refusals and complete model selection across 200 seeds.

# src/models/vehicles/land/AutoMovieArchetypePram.ts#AutoMovieArchetypePram.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypePram.create` forwards to `createPramArchetype`, returning an `IAutoMovieModelDeclaration` directly with `PRAM_BANDS`, required authored limits for bassinet clearance, depth, floor height, push-bar reach and grip diameter, wheels, push rods, bar, contacts and mass; the model compiler computes all draws, geometry, mass properties and contact frames.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `createPramArchetype` emits plain declaration nodes and arithmetic expressions over named dimensions only, with no local draw, compile calls or hardcoded bassinet or push-bar estimates.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The pram factory `AutoMovieArchetypePram.create` declares the pram's wheels, bassinet, push rods and handle bar; `archetypeFamilies.test.ts` checks its default, band extrema and refusals, and `pramCases.ts` plus `structureModels.test.ts` check wheel track, push-bar length and height, and bassinet bed placement.

# src/models/vehicles/land/AutoMovieArchetypeRickshaw.ts#AutoMovieArchetypeRickshaw.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The producer fixes the cart kind for its runner shafts and seat. The supplied location, measurements and seed belong to the same declaration as the selected cart.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `createRickshawArchetype` returns the runner-drawn rickshaw declaration with museum dimensions, shaft grip handles, footboard and wheel spins directly, delegating shaft geometry and running-gear resolution to the model compiler.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeRickshaw.create` builds the runner-drawn rickshaw and its read Edo and Powerhouse models. `AutoMovieArchetypeCart.test.ts` checks the wrapper's parts, dimensions, affordances and shared model laws against the cart kind and refuses negative mass, while `cartModels.test.ts` checks the rickshaw kind's fixed figures, model refusals and ranges.

# src/models/vehicles/land/AutoMovieArchetypeShoppingTrolley.ts#AutoMovieArchetypeShoppingTrolley.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The producer fixes the cart kind for its basket and four castors. The supplied location, measurements and seed belong to the same declaration as the selected cart.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `createShoppingTrolleyArchetype` maps the Wanzl castor diameter choice, basket dimensions, push-bar handle and load floor into an `IAutoMovieModelDeclaration` with no local geometry or clearance computation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeShoppingTrolley.create` builds the four-castor shopping trolley with its back bar and basket floor. `AutoMovieArchetypeCart.test.ts` checks its parts, dimensions, affordances and shared model laws against the trolley kind and refuses negative mass, while `cartModels.test.ts` checks the trolley kind's castor and model options and refusals.

# src/models/vehicles/land/AutoMovieArchetypeTransitBus.ts#AutoMovieArchetypeTransitBus.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The producer returns an `IAutoMovieModelDeclaration` directly with the `aisleWidth` draw band, fixed body/door/seat/bar parts, window-bay repeats, slider joints, sites and curb mass; the model compiler draws the aisle width and computes placed geometry, repeated bays, mass and contacts.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Its helpers assemble declarative box, bar and window-bay rows and bind seat support offsets and aisle width to `aisleWidth`; no loft, sweep, boolean, mass sum, solver or placement routine runs in the producer.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeTransitBus.create` declares the transit bus's floor aisle, doors, poles, seats and deck strips; `passengerVehicleModels.test.ts` compiles and inspects the bus mass, aisle band, door operation, pole clearances, seats and deck strips through prepared model reads, and `transitBusCases.ts` checks its public case promises with the shared model laws.

# src/models/vehicles/land/AutoMovieArchetypeWagon.ts#AutoMovieArchetypeWagon.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The producer fixes the cart kind for its load bed, pole and steering axle. The supplied location, measurements and seed belong to the same declaration as the selected cart.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `createWagonArchetype` declares the Army wagon's board bed, front steering pivot, drawbar pitch hinge, four wheel spins and steel-on-stone tyre metadata directly as declaration data without solving steering or suspension locally.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeWagon.create` builds the four-wheeled wagon with its bed, turning front axle and pole. `AutoMovieArchetypeCart.test.ts` checks its parts, dimensions, affordances and shared model laws against the wagon kind and refuses negative mass, while `cartCases.ts`, `cartFloor.test.ts` and `cartModels.test.ts` check the Army wagon figures, grounded wheels and free dimensions.

# src/models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createHub

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeWheelService.createHub` forwards to `createWheelServiceHub`, which builds an `IAutoMovieModelDeclaration` via `declareWheelServicePart` declaring the fixed carrier box, axle flange and pilot struts, `mount`, `fastenerMount` and `liftPoint` sockets and authored mass for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `createWheelServiceHub` uses only `WHEEL_SERVICE_SIZE` differences (`carrierFront - carrierBack`, `2 * carrierDrop`) and `AXLE` frame constants inside plain declaration records; it invokes no solver, placement routine or local mass calculation.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeWheelService.createHub` builds the stock wheel hub with an axle seat, outward pilot face and underside lift point; `AutoMovieArchetypeWheelService.test.ts` checks its default id, mount and pilot positions and axes, the underside lift direction, and that the pilot runs out of the flange's face concentric with the mount to the fastener mount at its end.

# src/models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createWheel

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeWheelService.createWheel` forwards to `createWheelServiceWheel`, which builds an `IAutoMovieModelDeclaration` via `declareWheelServicePart` declaring the tyre and rim rings, bore `mount` socket, opposed `gripLeft` and `gripRight` hooks and authored mass for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `createWheelServiceWheel` emits only static `WHEEL_SERVICE_SIZE` ring geometry and mirrored grip contact descriptors through `declareWheelServicePart`; the model compiler computes meshes, contact frames and inertia.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeWheelService.createWheel` builds the upright detachable wheel resting on its tyre with a hub-mating bore and mirrored outward grips; `AutoMovieArchetypeWheelService.test.ts` checks the floor touch, matching mount frame and opposed grip orientations.

# src/models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createFastener

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeWheelService.createFastener` forwards to `createWheelServiceFastener`, which returns an `IAutoMovieModelDeclaration` via `declareWheelServicePart` declaring the stem, hexagonal head, axial `turn` joint, `mount` and carried `drive` sockets and authored mass for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `createWheelServiceFastener` specifies only stock hex fastener dimensions and the axial `turn` joint metadata in declaration nodes; joint rotation, phase alignment and mass properties remain compiler-owned.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeWheelService.createFastener` builds the stem and hex head turning together on the hub axle; `AutoMovieArchetypeWheelService.test.ts` checks the mount and drive faces, the crank joint's travel, the turned head and carried drive rotation, and the stationary mount.

# src/models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createWrench

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeWheelService.createWrench` forwards to `createWheelServiceWrench`, which returns an `IAutoMovieModelDeclaration` via `declareWheelServicePart` declaring the hex cup socket, extension shaft, side bar, `drive` and `grip` sites and authored mass for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `createWheelServiceWrench` assembles only `WHEEL_SERVICE_SIZE` socket, extension and bar part records and `drive`/`grip` site descriptors without computing recess fit, clearance or inertia locally.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeWheelService.createWrench` builds the socket wrench with its drive recess at the origin and a grip on the side-projecting bar; `AutoMovieArchetypeWheelService.test.ts` checks the drive and grip frames, that the grip's aperture is the bar's width, and that the bar rises from the extension's end with the grip on it.

# src/models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createJack

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Factory `AutoMovieArchetypeWheelService.createJack` forwards to `createWheelServiceJack`, which returns an `IAutoMovieModelDeclaration` via `declareWheelServicePart` declaring the jack housing, rack guide, saddle, crank `turn` joint, coupled `lift` slider, `handle` and `saddle` sites and authored mass for the model compiler.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `createWheelServiceJack` binds only the crank-to-rack coupling ratio and stock jack part dimensions into declaration records; crank sweep, saddle travel limits and inertia are evaluated by the model compiler.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeWheelService.createJack` builds the rack jack whose saddle starts level with the hub underside and rises through its crank-driven lift; `AutoMovieArchetypeWheelService.test.ts` checks the rest saddle height, the 0.08 m rise after a full turn and the turn-limit refusal.

# src/models/vehicles/land/AutoMovieArchetypeWheelbarrow.ts#AutoMovieArchetypeWheelbarrow.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The producer fixes the cart kind for its tray, single wheel and two grips. The supplied location, measurements and seed belong to the same declaration as the selected cart.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Helper `createWheelbarrowArchetype` declares the Matador wheelbarrow tray, single front wheel, rest legs, paired handgrips and rubber-tyre rest metadata as plain AST data, leaving grounding, balance and geometry to the model compiler.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeWheelbarrow.create` builds the wheelbarrow's tray, front wheel, legs and two push handles. `AutoMovieArchetypeCart.test.ts` checks its parts, dimensions, affordances and shared model laws against the wheelbarrow kind and refuses negative mass, while `cartCases.ts` checks the Matador wheelbarrow grip spacing, handle height and tray promises.

# src/models/vehicles/land/AutoMovieArchetypeWheelchair.ts#AutoMovieArchetypeWheelchair.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Each manual chair selects one catalogue row, its adjustment ranges and its wheel equipment. The declaration names the two rear spins for the differential drive.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The wheel diameter and handrim diameter remain separate measurements. The compiler reads the axle and rolling radii from the resolved chair.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

AutoMovieArchetypeWheelchair.test.ts checks rear wheel spins, differential drive, the transport chair and foot-drop ranges. wheelchairCases.ts checks the selected seat, arm and wheel dimensions.

# src/models/vehicles/land/AutoMovieArchetypeWheelchair.ts#AutoMovieArchetypeWheelchair.ranges

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The function reads the published wheelchair sheet row and returns its stated range as model band records for the model compiler to use when drawing dimensions; it computes no geometry, placement or mass.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The helper only converts published sheet figures into band data and finds the named model row; it holds no hidden solver, search, loft, sweep, boolean, mass sum or placement routine.

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeWheelchair.ranges` returns the footrest and optional overall-length bands of a named chair model; `AutoMovieArchetypeWheelchair.test.ts` checks both kinds' foot-drop bands are positive ordered ranges and refuses a negative foot-drop value through the public factory.
