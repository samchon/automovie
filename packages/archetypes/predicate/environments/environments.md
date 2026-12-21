# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.create

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Preserved legacy recipe entry point over the Environment compiler, not a layout declaration.

`create` tags the ordered entries as an environment. Anchor references keep each path segment, including literal slashes.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only the genuine Environment compiler computes the recipe's place.

Only the SDK test and capture callers request compilation. The declaration carries no runtime state.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

Public SDK tests check the assembled environment's references, refusals and door clearances.

`AutoMovieArchetypeEnvironment.create.test.ts` requests placement through the compiler and checks forward references, missing anchors, source order and cycles.

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.building

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Layout data only in the building module declaration.

`AutoMovieArchetypeEnvironment.building` returns the declaration result directly from `declareEnvironmentBuilding` (levels, rooms, openings, stairs or an exterior mass, defaults and door family declarations), with refusals limited to model-compiler door admission. It keeps no callback, layout solver, cache or geometric check; the Environment compiler computes walls, openings, slabs, stairs, placement, passages, support and shared results.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine compiler services are reached for a building.

The `declareEnvironmentBuilding` path for `AutoMovieArchetypeEnvironment.building` reaches only the genuine Environment compiler for layout and the model compiler for door declarations; no helper hides a moved calculation, local solver or cache.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

Public SDK tests check the building's doors, windows, masses and routes.

`AutoMovieArchetypeEnvironment.building` promises walled rooms joined by doors and flights, windows cut from their sills, and exterior masses. `AutoMovieArchetypeEnvironment.building.test.ts` "stages the open leaf where the record places it, inside its sweep" checks a door leaf, "cuts a window from its sill with no leaf and no connector" and "stands a window anchor on its wall at the stated offset" check windows, "joins two rooms through the open door, and no room outdoors" checks a passage, "keeps a polygon footprint's hole and stands an exterior as one closed mass" checks a mass, and "refuses a door family option and a turn past the hinge" checks refusals; `AutoMovieArchetypeEnvironment.route.test.ts` "plan through the stock building as a writer would: a door standing open is a passage, and the stair flight is never walked under" checks a route through it.

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.lift

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Layout data only in the lift module declaration.

`AutoMovieArchetypeEnvironment.lift` returns the declaration result directly from `declareEnvironmentLift` (stops, rest, gap, landing, wall/shaft/landing data, car/doors/call model sources and call height), with refusals limited to elevator model admission. It keeps no callback, layout solver, cache or geometric check; the Environment compiler computes the shaft, stops, landing placements, passages, support and shared results.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine compiler services are reached for a lift.

The `declareEnvironmentLift` path for `AutoMovieArchetypeEnvironment.lift` reaches only the genuine Environment compiler for layout and the model compiler through the elevator family declarations; stop-height validation is left to the Environment compiler and no helper hides a calculation.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

Public SDK tests check the lift's stops, doors and refusals.

`AutoMovieArchetypeEnvironment.lift` promises an elevator that stops at numeric, tagged-height or named-sill stops with only the rest stop's doors open. `AutoMovieArchetypeEnvironmentLift.test.ts` checks it in "travels the whole rise, each middle landing at its fraction", "holds only the rest stop's doors open", "reads a tagged height stop as the bare height", "stops at a named sill on its shaft axis and refuses one off the axis by its distance" (a sill 0.2 m off +X refused at `stops.deck.at.anchor`), "refuses two stops closer than a doorway is high, naming the upper stop and the one below" (`stops.roof.at`), "refuses a gap under the car leaf's depth" and "refuses an impossible car and builds nothing" (a negative car `door` refused at its path).

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.passage

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Layout data only in the passage module declaration.

`AutoMovieArchetypeEnvironment.passage` returns the declaration data directly from `declareEnvironmentPassage` (endpoint names, fitted ends, span form, width, headroom and finish). It keeps no callback, layout solver, cache or geometric check; the Environment compiler computes span placement, geometry, routes and support.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine compiler services are reached for a passage.

The `declareEnvironmentPassage` path for `AutoMovieArchetypeEnvironment.passage` only maps authored endpoints and dimensions to layout data; no helper hides a calculation, and the Environment compiler computes every span result.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

Public SDK tests check each span form and each refused field.

`AutoMovieArchetypeEnvironment.passage` promises a bridge, ramp or flight between two named landings that meets an opening square. `AutoMovieArchetypeEnvironment.passage.test.ts` "spans two landings as a deck, a slope or steps" checks each form, "takes one flight of 2 to AutoMovieArchetypeStairs.STEPS steps and refuses others with that range" checks the flight count, "refuses a bridge between unlevel landings at its to", "refuses a ramp steeper than its maximum slope at its form.maximumSlope", "refuses stairs between level landings at its to", "refuses stairs of one step at its form.steps.count", "refuses a deck of no width at its width", "refuses a deck of no thickness at its form.thickness" and "refuses a deck of no headroom at its headroom" check each refusal at that one `entries.span.content` field, "fits an opening named as one and lands a plain anchor as it stands" checks both end forms, and "meets an opening square and refuses an oblique approach" refuses an approach degrees off square at `from`.

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.model

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Layout data only in the model module declaration.

`model` tags a model declaration or reference with its local rigid anchors, space and prop claims.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine compiler services are reached for a model entry.

The compiler admits the anchor rotations and places the model in the environment.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

Public SDK tests check the model entry's anchors, space, sharing and refusals.

`AutoMovieArchetypeEnvironment.model` promises a model entry whose authored anchors, standable space and prop facts the compiler publishes where the entry stands, and refuses an anchor with a non-unit rotation. `AutoMovieArchetypeEnvironment.model.test.ts` "publishes an authored anchor under its entry, carried by the placement, and a stated prop as a runtime prop" checks the anchor at the entry offset plus its own and the runtime prop `site/block`, "stands a stated space with its entry, shifted and turned, and refuses one on a leaning frame" checks the walkable surface and its height anchor carried by the entry's staged frame and a space on a tilted entry refused, "shares one compiled model across entries of equal declared sources" checks one runtime model staged for two entries, and "refuses a non-unit anchor rotation by its path" checks the refusal.

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.terrain

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Layout data only in the terrain module declaration.

`AutoMovieArchetypeEnvironment.terrain` returns the declaration result directly from `declareEnvironmentTerrain` (extent, relief, pad/path/water/region/hole/amenity declarations and default finishes, plus planting records whose tree models come from the tree family declaration). It keeps no callback, layout solver, cache or geometric check; the Environment compiler computes relief, grading, paths, routes, planting places, support and shared results.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine compiler services are reached for terrain.

The `declareEnvironmentTerrain` path for `AutoMovieArchetypeEnvironment.terrain` emits only plain `IAutoMovieEnvironmentTerrain` layout data, finish colors and `declareTerrainPlantings` tree declarations (`createTreeArchetype`), leaving relief synthesis, grading, per-planting seed derivation, placement and color conversion to the Environment and model compilers.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

Public SDK tests check the terrain's ground, grading and planting.

`AutoMovieArchetypeEnvironment.terrain` promises walkable ground shaped by its relief, holes, pads, paths and water, with trees planted inside their outlines. `AutoMovieArchetypeEnvironmentTerrain.test.ts` "stands a plane relief at its height plus its rise along X and Z" checks the ground height against the plane, "supports nothing inside a hole or a cut pad and the ground around both" checks the holes, "grades a pad at its height, with its shoulder and slope options changing the falloff" and "returns the ground one in two past the level half of a one-metre shoulder where the author states neither, and as they state where they do" check the graded heights, "refuses more trees than the disk holds with the number that fits, and that number stands" checks tree capacity, and "refuses a lane and a pond that ask for different heights, naming both" checks a refusal.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.prop

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Layout data only in the prop module declaration.

`AutoMovieArchetypeEnvironmentFurnishing.prop` returns the declaration data directly from `createEnvironmentProp` (the model source and declared prop claims, articulation or asset reference). It keeps no callback, layout solver, cache or geometric check; the Environment compiler stages the prop and resolves its anchors, support and shared results.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine compiler services are reached for a prop.

The `createEnvironmentProp` path for `AutoMovieArchetypeEnvironmentFurnishing.prop` only reads the supplied model or model source and copies prop data; no helper hides a calculation, and the Environment compiler computes every staged result.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

Public SDK tests check the prop's anchors, placement claims and support.

`AutoMovieArchetypeEnvironmentFurnishing.prop` promises a placed prop whose model affordances become anchors under its occurrence and whose stated placement the compiler holds other props to. `AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts` "a prop publishes each model affordance as an anchor under its occurrence and leaves unstated articulation null" checks those anchors and the runtime prop's null articulation, "a prop's stated placement keeps its clearance free of another prop, and without it the same stand is admitted" checks a crate in the `swing` clearance refused by name, the crate further off admitted, and the same stand admitted without the placement, and `AutoMovieArchetypeEnvironment.support.test.ts` "leaves no stock interior or outdoor piece floating or sunk" stands a rock and a bench prop on terrain amenities without floating or sinking, while "hangs a mirror placed by a wall relation on that wall, and floats it 0.1 m off by coordinates" reports a mirror prop placed 0.1 m off the wall as floating.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.cafeKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Layout data only in the cafe-kit module declaration.

`AutoMovieArchetypeEnvironmentFurnishing.cafeKit` returns the declaration result directly from `createCafeKit` (room size, counter, table/chair pieces and repeated table rows with declared relations, clearances and family model sources). It keeps no callback, layout solver, cache or geometric check; the Environment compiler places every piece and judges capacity, clearance and support.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine compiler services are reached for the cafe kit.

The `createCafeKit` path for `AutoMovieArchetypeEnvironmentFurnishing.cafeKit` reaches only the model compiler through table and seat declarations; `declareFurnishing` maps the table row, the counter approach and any overrides to declaration data, and the Environment compiler admits the room, the aisle and the override names and lays the row.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

Public SDK tests check the cafe's counter approach, groups and capacity.

`AutoMovieArchetypeEnvironmentFurnishing.cafeKit` promises a counter with a clear approach and dining groups laid one aisle apart up to the room's capacity. `AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts` "an office chair's front meets its desk's front edge, and a cafe group keeps an aisle clear of the counter" checks no table or chair in the counter's approach, "a cafe centres its counter on -z, sets each chair's front against its table and keeps groups past the approach" checks the counter and chairs, and "a kit refuses a row of no group by the row's count" checks `rows.table.count`; `AutoMovieArchetypeEnvironmentFurnishing.test.ts` "a cafe asked for a table over its room's capacity names the count that fits, and that count furnishes" and "an override of one chair of a group stands it at the stated origin and leaves the other groups" check capacity and group overrides.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.officeKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Layout data only in the office-kit module declaration.

`AutoMovieArchetypeEnvironmentFurnishing.officeKit` returns the declaration result directly from `createOfficeKit` (room size, filing cabinet, bookcase, desk/chair pieces and repeated desk rows with declared relations, clearances and family model sources). It keeps no callback, layout solver, cache or geometric check; the Environment compiler places every piece and judges capacity, clearance and support.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine compiler services are reached for the office kit.

The `createOfficeKit` path for `AutoMovieArchetypeEnvironmentFurnishing.officeKit` reaches only the model compiler through table, seat and storage declarations; `declareFurnishing` maps the desk row, the filing cabinet's clear floor and any overrides to declaration data, and the Environment compiler admits the room, the aisle and the override names and stands each desk group.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

Public SDK tests check the office's desk groups, walls and capacity.

`AutoMovieArchetypeEnvironmentFurnishing.officeKit` promises desk groups with each chair at its desk's front, a filing cabinet with clear floor on `-x` and a bookcase on `+x`. `AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts` "an office chair's front meets its desk's front edge, and a cafe group keeps an aisle clear of the counter" checks each chair against its desk edge, "each office chair faces its desk and the filing cabinet's clear floor holds no chair" checks the facing and the clear floor, and "an office stands the filing cabinet and bookcase on their walls and refuses more desks than fit" checks the walls and the capacity refusal; `AutoMovieArchetypeEnvironmentFurnishing.test.ts` "an override moves the coffee table alone, and the cabinet stands its overhang from the corner" checks the cabinet's centre half its 0.76 m clear floor in from the corner.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.bedroomKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Layout data only in the bedroom-kit module declaration.

`AutoMovieArchetypeEnvironmentFurnishing.bedroomKit` returns the declaration result directly from `createBedroomKit` (room size, bed, wardrobe and chest pieces with wall/next relations, clearances and family model sources), with parameter refusals from `fits` admission. It keeps no callback, layout solver, cache or geometric check; the Environment compiler places every piece and judges capacity, clearance and support.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine compiler services are reached for the bedroom kit.

The `createBedroomKit` path for `AutoMovieArchetypeEnvironmentFurnishing.bedroomKit` composes plain `IAutoMovieEnvironmentFurnishing` layout data with bed, wardrobe and chest model declarations (`createPlatformBedArchetype`, `createHingedCabinetArchetype`, `createDrawerUnitArchetype`) and `minimumGap: 0` relation bounds, leaving all parameter admission and placement to the Environment and model compilers.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

Public SDK tests check the bedroom's walls, side clearances and gap.

`AutoMovieArchetypeEnvironmentFurnishing.bedroomKit` promises a bed centred on `-z` with side clearances, and a wardrobe then a chest `chestGap` apart on `+z`. `AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts` "a bedroom centres the bed's head on the -z wall, sets the wardrobe then the chest on +z, and honours chestGap" checks the layout, and "a bedroom 0.10 m wider than the bed and both side clearances fits, and one 0.10 m narrower is refused" checks the side clearances at the boundary; `AutoMovieArchetypeEnvironmentFurnishing.test.ts` "a kit refuses only its own negative gap, and the compiler refuses a room and an aisle without size together" checks the negative `chestGap` refused at `$input.chestGap`.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Layout data only in the furnished-room module declaration.

`AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom` returns the declaration result directly from `createFurnishedRoom` (room size, named pieces, compiler relations and clearances, overrides and kept-clear areas), with relation refusals delegated to the compiler's relation admission. It keeps no callback, layout solver, cache or geometric check; the Environment compiler places every piece, measures rest boxes and judges capacity, clearance, support and shared results.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine compiler services are reached for a furnished room.

The `createFurnishedRoom` path for `AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom` maps each piece's authored `place` relation and `clear` free spaces into plain `IAutoMovieEnvironmentFurnishing` data via `declareFurnishing`, leaving relation validation, room/aisle admission, override checks and placement to the Environment compiler.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

Public SDK tests check the room's relations, clearances and intrusions.

`AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom` promises pieces placed by wall, after, facing or absolute relations, each keeping its named clearances clear of walls, pieces and kept-clear floor. `AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts` "a furnished room meets the four walls inward" checks each wall piece touching its wall with its front facing in, and "a furnished room hangs a wall piece at its stated elevation and refuses repeated or empty clearances by name" checks a panel at 1.2 m and the `clear.reach` and `clear.none.depth` refusals; `AutoMovieArchetypeEnvironmentFurnishing.test.ts` "a furnished room keeps its relations, clearances and refusals", "a crate stood in a kept-clear swing, beyond a wall or in a floor kept clear is refused" and "a room turned a quarter about the vertical carries its furniture with it" check relations, intrusions and a turned room.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.gymKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Layout data only in the gym-kit module declaration.

`AutoMovieArchetypeEnvironmentFurnishing.gymKit` returns the declaration result directly from `createGymKit` (room size and repeated bench/dumbbell station rows with declared relations, clearances and family model sources). It keeps no callback, layout solver, cache or geometric check; the Environment compiler places every piece and judges capacity, clearance and support.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine compiler services are reached for the gym kit.

The `createGymKit` path for `AutoMovieArchetypeEnvironmentFurnishing.gymKit` reaches only the model compiler through bench and dumbbell declarations; `declareFurnishing` maps the station row and any overrides to declaration data, and the Environment compiler admits the room, the row's aisle and the override names and lays the stations.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

Public SDK tests check the gym's stations, aisles and capacity.

`AutoMovieArchetypeEnvironmentFurnishing.gymKit` promises bench stations with a dumbbell on each side, laid one aisle from the walls and from each other. `AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts` "repeated groups stand one aisle from the walls and from each other, and a wider aisle widens both" checks two stations at the default 0.915 m and a 1.4 m aisle, and "a gym sets a dumbbell on each side of the bench on the floor and refuses more stations than fit" checks the station and the capacity refusal; `AutoMovieArchetypeEnvironmentFurnishing.test.ts` "a kit refuses only its own negative gap, and the compiler refuses a room and an aisle without size together" checks a sizeless room refused at `room.width` and a zero aisle at `rows.bench.aisle`.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.kitchenKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Layout data only in the kitchen-kit module declaration.

`AutoMovieArchetypeEnvironmentFurnishing.kitchenKit` returns the declaration result directly from `createKitchenKit` (room size, refrigerator, counters and range with declared wall/next relations, work-aisle clearances chosen by the typed one or two cooks, and family model sources), with no local refusal. It keeps no callback, layout solver, cache or geometric check; the Environment compiler places the run and judges capacity, clearance and support.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine compiler services are reached for the kitchen kit.

The `createKitchenKit` path for `AutoMovieArchetypeEnvironmentFurnishing.kitchenKit` reaches only the model compiler through refrigerator, range and counter declarations; `declareFurnishing` maps the run and any overrides to declaration data, and the Environment compiler admits the room and the override names and judges each work aisle.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

Public SDK tests check the kitchen's work aisle, range height and overrides.

`AutoMovieArchetypeEnvironmentFurnishing.kitchenKit` promises a `-z` run of refrigerator, counter, range and counter whose work aisle is the NKBA one-cook or wider two-cook depth. `AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts` "a kitchen leaving 1.10 m before its run serves one cook and refuses two at the work aisle" checks the cook count changing the aisle, and "a kitchen stands the range top level with its counters across seeds" checks the range height; `AutoMovieArchetypeEnvironmentFurnishing.test.ts` "an override names a piece the kit furnishes, and any other name is refused with the roles that may be named" checks an unknown override refused at `overrides.no-such-piece` with the four roles.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Layout data only in the living-room-kit module declaration.

`AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit` returns the declaration result directly from `createLivingRoomKit` (room size, sofa, coffee table, armchairs and bookcase with declared wall/beside relations, clearances and family model sources), with parameter refusals from `fits` admission. It keeps no callback, layout solver, cache or geometric check; the Environment compiler places every piece and judges capacity, clearance and support.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine compiler services are reached for the living-room kit.

The `createLivingRoomKit` path for `AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit` composes plain `IAutoMovieEnvironmentFurnishing` layout data with sofa, coffee table, armchair and bookcase model declarations (`createSeat`, `createTableArchetype`, `createBookcaseArchetype`) and `minimumGap: 0` gap bounds, leaving admission and layout solving to the Environment and model compilers.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

Public SDK tests check the living room's gaps, reseeding and overrides.

`AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit` promises a sofa on `-z`, a coffee table `tableGap` out from it, two armchairs `tableGap` beyond the table and a bookcase on `-x`. `AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts` "a living room centres the bookcase on the -x wall, keeps both table gaps and spaces the armchairs about the sofa" checks the gaps, and "reseeding changes the sofa and the coffee table follows it at tableGap" checks the table following a resized sofa; `AutoMovieArchetypeEnvironmentFurnishing.test.ts` "a kit override that overlaps keepClear names the nearest clear origin, leaves the room with a range, or finds no clear origin" checks override refusals at `overrides.coffee` and `overrides.coffee.at.x`, and "a kit refuses only its own negative gap, and the compiler refuses a room and an aisle without size together" checks `$input.tableGap`.

# src/environments/AutoMovieArchetypeEnvironmentRide.ts#AutoMovieArchetypeEnvironmentRide.coasterCar

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Family model declaration rather than an environment layout.

The car declares box connections, a forward seat and a boarding surface on the positive X side. Its draw has no free dimensions. The compiler publishes the contacts and rest extent.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine model-compiler services are reached for the coaster car.

The `coasterCarEnvironmentRideArchetype` path for `AutoMovieArchetypeEnvironmentRide.coasterCar` returns a plain `IAutoMovieModelDeclaration` built from `declareBoxes` and static seat/boarding site data with `physics: null`, leaving compilation and rest-extent evaluation to the model compiler.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

Public SDK tests check the car's rest box, threshold and seat.

`AutoMovieArchetypeEnvironmentRide.coasterCar` promises a car standing above its track-height origin with a level boarding threshold on `+X` and a seat facing `+Z`. `AutoMovieArchetypeEnvironmentRide.test.ts` "stands above its track-height origin with a level threshold on +X and a seat facing +Z" checks the rest box, the threshold and the seat, and "anchors a stop at the boarding threshold of the car held there" checks a tracked ride's stop at that threshold.

# src/environments/AutoMovieArchetypeEnvironmentRide.ts#AutoMovieArchetypeEnvironmentRide.trackedRide

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Layout data only in the tracked-ride module declaration.

`AutoMovieArchetypeEnvironmentRide.trackedRide` returns the declaration result directly from `declareEnvironmentRide` (path, car model source with rest distance, rail defaults, named station platforms at authored distances and finish data). It keeps no callback, layout solver, cache or geometric check; the Environment compiler computes the path frames, car placement, platforms, support, passages and shared results.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine compiler services are reached for a tracked ride.

The `declareEnvironmentRide` path for `AutoMovieArchetypeEnvironmentRide.trackedRide` only copies the authored path, car, stops and layout defaults into layout data; the Environment compiler is the sole path that computes placement, rails, platforms and support, and no helper hides a calculation.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

Public SDK tests check the ride's rest, gauge, platforms and stop range.

`AutoMovieArchetypeEnvironmentRide.trackedRide` promises a car held at its rest distance along a railed path, with a walkable platform at each named stop. `AutoMovieArchetypeEnvironmentRide.test.ts` "stands the car at its rest distance along the path" checks the rest, "spaces the two rails by the stated gauge, the default 1.2 m otherwise" checks the gauge, "walks one platform for the stop" checks the platform, "refuses a stop past the end of the path with the path's range" checks `stations.beyond.at` with the 0 to 10 m range, and "refuses a car that names no boarding surface" checks that refusal.
