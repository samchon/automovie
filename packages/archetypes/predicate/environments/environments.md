# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.create

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Preserved legacy recipe entry point over the Environment compiler, not a layout declaration.

`AutoMovieArchetypeEnvironment.create` forwards its environment declaration directly to `AutoMovieCoreEnvironmentCompiler.compile`. All placement, ordering, geometry, support and clearances are computed by the Environment compiler; the helper keeps no callback, recipe adapter, local layout solver, local cache or geometric check.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only the genuine Environment compiler computes the recipe's place.

The `AutoMovieArchetypeEnvironment.create` path reaches only the genuine `AutoMovieCoreEnvironmentCompiler.compile` service; no helper hides a moved calculation, local solver or cache.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The source function `AutoMovieArchetypeEnvironment.create` forwards a list of entries to the Environment compiler and returns the admitted environment; `AutoMovieArchetypeEnvironment.building.test.ts`'s "states a valid built environment", `AutoMovieArchetypeEnvironment.passage.test.ts`'s "spans two landings as a deck, a slope or steps", `AutoMovieArchetypeEnvironmentLift.test.ts`'s lift travel and landing tests, and `AutoMovieArchetypeEnvironment.model.test.ts`'s "passes a declared source through and shares its compiled model across entries" exercise the assembled public entry, while `AutoMovieArchetypeEnvironment.test.ts` checks its station views.

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.building

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Layout data only in the building module declaration.

`AutoMovieArchetypeEnvironment.building` returns the declaration result directly from `declareEnvironmentBuilding` (levels, rooms, openings, stairs or an exterior mass, defaults and door family declarations), with refusals limited to model-compiler door admission. It keeps no callback, layout solver, cache or geometric check; the Environment compiler computes walls, openings, slabs, stairs, placement, passages, support and shared results.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine compiler services are reached for a building.

The `declareEnvironmentBuilding` path for `AutoMovieArchetypeEnvironment.building` reaches only the genuine Environment compiler for layout and the model compiler for door declarations; no helper hides a moved calculation, local solver or cache.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The source function `AutoMovieArchetypeEnvironment.building` declares the levels, rooms, openings, stairs and exterior mass for the compiler; `AutoMovieArchetypeEnvironment.building.test.ts` checks the open and closed leaf sweeps, named leaf panel and quarter-turn open state, window cut from its sill, threshold walking, room and stair connectors, deterministic door naming, refuses impossible openings and turns past the hinge by name, keeps a polygon hole on the declared mass, stands an exterior as one closed mass and admits a turned block, and `AutoMovieArchetypeEnvironment.route.test.ts` plans through the stock building.

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.lift

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Layout data only in the lift module declaration.

`AutoMovieArchetypeEnvironment.lift` returns the declaration result directly from `declareEnvironmentLift` (stops, rest, gap, landing, wall/shaft/landing data, car/doors/call model sources and call height), with refusals limited to elevator model admission. It keeps no callback, layout solver, cache or geometric check; the Environment compiler computes the shaft, stops, landing placements, passages, support and shared results.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine compiler services are reached for a lift.

The `declareEnvironmentLift` path for `AutoMovieArchetypeEnvironment.lift` reaches only the genuine Environment compiler for layout and the model compiler through the elevator family declarations; stop-height validation is left to the Environment compiler and no helper hides a calculation.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The source function `AutoMovieArchetypeEnvironment.lift` declares stop, rest, gap, landing, shaft and door data for the elevator car; `AutoMovieArchetypeEnvironmentLift.test.ts` checks one door set per stop, floor and sill surfaces on the cab and each landing, middle landing fractions, only the rest stop's doors held open, sills on the shaft axis with approach along the turned +Z, gaps under the car leaf's depth and stops closer than a doorway, reported together, and an impossible car refused without building.

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.passage

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Layout data only in the passage module declaration.

`AutoMovieArchetypeEnvironment.passage` returns the declaration data directly from `declareEnvironmentPassage` (endpoint names, fitted ends, span form, width, headroom and finish). It keeps no callback, layout solver, cache or geometric check; the Environment compiler computes span placement, geometry, routes and support.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine compiler services are reached for a passage.

The `declareEnvironmentPassage` path for `AutoMovieArchetypeEnvironment.passage` only maps authored endpoints and dimensions to layout data; no helper hides a calculation, and the Environment compiler computes every span result.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The source function `AutoMovieArchetypeEnvironment.passage` declares endpoints, fitted ends, span form, width, headroom and finish; `AutoMovieArchetypeEnvironment.passage.test.ts` checks endpoint names normalized from anchor and opening forms with fitted-end marks, the deck, slope and steps span, 2-to-`AutoMovieArchetypeStairs.STEPS` flight counts and refusal of others with that range, square opening meetings with oblique approach refusal, slope limit admission, plain and opening anchor landing, and refusal of an opening end whose anchor is no opening.

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.model

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Layout data only in the model module declaration.

`AutoMovieArchetypeEnvironment.model` returns the declaration result directly from `declareEnvironmentModel` (model source, rigid anchor records, space and prop facts), with refusals limited to non-unit-scale anchor admission. It keeps no callback, layout solver, cache or geometric check; the Environment compiler computes placement, anchor frames, spaces, support and shared results.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine compiler services are reached for a model entry.

The `declareEnvironmentModel` path for `AutoMovieArchetypeEnvironment.model` only admits unit-scale anchors through `declareRigidFrame` and copies declaration data; no helper hides a calculation, and the Environment compiler is the sole placement path.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The source function `AutoMovieArchetypeEnvironment.model` passes a declared model source or authored anchor data to the compiler; `AutoMovieArchetypeEnvironment.model.test.ts` checks that a shared source compiles once across entries, that a prop, furnished piece and ride car keep their declared source, and that a scaled authored anchor is refused by its path.

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.terrain

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Layout data only in the terrain module declaration.

`AutoMovieArchetypeEnvironment.terrain` returns the declaration result directly from `declareEnvironmentTerrain` (extent, relief, pad/path/water/region/hole/amenity declarations and default finishes, plus planting records whose tree models come from the tree family declaration). It keeps no callback, layout solver, cache or geometric check; the Environment compiler computes relief, grading, paths, routes, planting places, support and shared results.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine compiler services are reached for terrain.

The `declareEnvironmentTerrain` path for `AutoMovieArchetypeEnvironment.terrain` reaches only genuine services: the Environment compiler for terrain layout, the model compiler through tree declarations, `AutoMovieCoreRandom.deriveNumericSeed` via `deriveArchetypeSeed` for per-planting seeds, and `AutoMovieCoreMath.linearColorToSrgbHex` for finish color conversion.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The source function `AutoMovieArchetypeEnvironment.terrain` declares extent, relief, pads, paths, water, regions, holes, amenities and planting records; `AutoMovieArchetypeEnvironmentTerrain.test.ts` checks ground and path walking, route width and grounded ends, point sampling and water refusal, conflicting heights and steep ways refused by name, tree placement, species, declaration planting repeat and capacity, every tree's bands, clearing and lean, shared names, and pad grading with the default 1:2 slope and authored shoulder and slope options.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.prop

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Layout data only in the prop module declaration.

`AutoMovieArchetypeEnvironmentFurnishing.prop` returns the declaration data directly from `createEnvironmentProp` (the model source and declared prop claims, articulation or asset reference). It keeps no callback, layout solver, cache or geometric check; the Environment compiler stages the prop and resolves its anchors, support and shared results.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine compiler services are reached for a prop.

The `createEnvironmentProp` path for `AutoMovieArchetypeEnvironmentFurnishing.prop` only reads the supplied model or model source and copies prop data; no helper hides a calculation, and the Environment compiler computes every staged result.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The source function `AutoMovieArchetypeEnvironmentFurnishing.prop` declares a model source and its prop claims without layout; `AutoMovieArchetypeEnvironment.model.test.ts` checks a declared source kept on a prop and on a furnished piece, and `AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts` checks that a prop publishes each model affordance as an anchor under its occurrence and leaves unstated articulation null.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.cafeKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Layout data only in the cafe-kit module declaration.

`AutoMovieArchetypeEnvironmentFurnishing.cafeKit` returns the declaration result directly from `createCafeKit` (room size, counter, table/chair pieces and repeated table rows with declared relations, clearances and family model sources). It keeps no callback, layout solver, cache or geometric check; the Environment compiler places every piece and judges capacity, clearance and support.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine compiler services are reached for the cafe kit.

The `createCafeKit` path for `AutoMovieArchetypeEnvironmentFurnishing.cafeKit` reaches only the model compiler through table and seat declarations plus the Environment compiler for layout and `AutoMovieCoreModelCompiler.fits` admissions in `declareFurnishing`; no helper hides a calculation.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The source function `AutoMovieArchetypeEnvironmentFurnishing.cafeKit` declares the room size, counter, tables, chairs and repeated rows for the compiler; `AutoMovieArchetypeEnvironmentFurnishing.test.ts` checks the kit's documented roles, compiler furnishing, refusals of sizeless rooms or gaps, override range and capacity naming the fitting table count, and `AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts` checks the counter on -z, each chair's front against its table, group approach clearance and capacity refusal.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.officeKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Layout data only in the office-kit module declaration.

`AutoMovieArchetypeEnvironmentFurnishing.officeKit` returns the declaration result directly from `createOfficeKit` (room size, filing cabinet, bookcase, desk/chair pieces and repeated desk rows with declared relations, clearances and family model sources). It keeps no callback, layout solver, cache or geometric check; the Environment compiler places every piece and judges capacity, clearance and support.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine compiler services are reached for the office kit.

The `createOfficeKit` path for `AutoMovieArchetypeEnvironmentFurnishing.officeKit` reaches only the model compiler through table, seat and storage declarations plus the Environment compiler for layout and `AutoMovieCoreModelCompiler.fits` admissions in `declareFurnishing`; no helper hides a calculation.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The source function `AutoMovieArchetypeEnvironmentFurnishing.officeKit` declares the room, filing cabinet, bookcase, desks and chairs; `AutoMovieArchetypeEnvironmentFurnishing.test.ts` checks its roles, compiler furnishing and refusals, and `AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts` checks each chair facing its desk, the filing cabinet's clear floor holding no chair, wall placement and refusal of too many desks.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.bedroomKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Layout data only in the bedroom-kit module declaration.

`AutoMovieArchetypeEnvironmentFurnishing.bedroomKit` returns the declaration result directly from `createBedroomKit` (room size, bed, wardrobe and chest pieces with wall/next relations, clearances and family model sources), with parameter refusals from `fits` admission. It keeps no callback, layout solver, cache or geometric check; the Environment compiler places every piece and judges capacity, clearance and support.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine compiler services are reached for the bedroom kit.

The `createBedroomKit` path for `AutoMovieArchetypeEnvironmentFurnishing.bedroomKit` reaches only the model compiler through bed and storage declarations, `AutoMovieCoreModelCompiler.fits` for parameter admission, and the Environment compiler for layout; no helper hides a calculation.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The source function `AutoMovieArchetypeEnvironmentFurnishing.bedroomKit` declares the bed, wardrobe, chest and their wall relations and clearances; `AutoMovieArchetypeEnvironmentFurnishing.test.ts` checks the roles, furnishing and refusals, and `AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts` checks the bed's head centred on -z, wardrobe then chest on +z with `chestGap`, the bed-width capacity boundary and its refusal.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Layout data only in the furnished-room module declaration.

`AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom` returns the declaration result directly from `createFurnishedRoom` (room size, named pieces, compiler relations and clearances, overrides and kept-clear areas), with relation refusals delegated to the compiler's relation admission. It keeps no callback, layout solver, cache or geometric check; the Environment compiler places every piece, measures rest boxes and judges capacity, clearance, support and shared results.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine compiler services are reached for a furnished room.

The `createFurnishedRoom` path for `AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom` reaches the genuine `AutoMovieCoreEnvironmentCompiler.checkRelations` service for active relations and `AutoMovieCoreModelCompiler.fits` for dimension and row admission; `declareFurnishing` only maps relations, clearances, overrides and rows to layout data and hides no check or calculation.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The source function `AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom` declares named pieces, relations, clearances, overrides and kept-clear areas; `AutoMovieArchetypeEnvironmentFurnishing.test.ts` checks kept relations and clearances, refused intrusions and out-of-range overrides, a quarter-turned room carrying its furniture, override clearance origins and unknown piece names, and `AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts` checks the room meeting all four walls inward.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.gymKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Layout data only in the gym-kit module declaration.

`AutoMovieArchetypeEnvironmentFurnishing.gymKit` returns the declaration result directly from `createGymKit` (room size and repeated bench/dumbbell station rows with declared relations, clearances and family model sources). It keeps no callback, layout solver, cache or geometric check; the Environment compiler places every piece and judges capacity, clearance and support.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine compiler services are reached for the gym kit.

The `createGymKit` path for `AutoMovieArchetypeEnvironmentFurnishing.gymKit` reaches only the model compiler through load-model declarations plus the Environment compiler for layout and `AutoMovieCoreModelCompiler.fits` admissions in `declareFurnishing`; no helper hides a calculation.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The source function `AutoMovieArchetypeEnvironmentFurnishing.gymKit` declares repeated bench and dumbbell station rows; `AutoMovieArchetypeEnvironmentFurnishing.test.ts` checks the kit's roles, furnishing and refusals, and `AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts` checks a dumbbell on each side of the bench on the floor and refusal of more stations than fit.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.kitchenKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Layout data only in the kitchen-kit module declaration.

`AutoMovieArchetypeEnvironmentFurnishing.kitchenKit` returns the declaration result directly from `createKitchenKit` (room size, refrigerator, counters and range with declared wall/next relations, work-aisle clearances and family model sources), with a local parameter refusal for a cook count outside 1 or 2. It keeps no callback, layout solver, cache or geometric check; the Environment compiler places the run and judges capacity, clearance and support.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine compiler services are reached for the kitchen kit.

The `createKitchenKit` path for `AutoMovieArchetypeEnvironmentFurnishing.kitchenKit` reaches only the model compiler through appliance and table declarations plus the Environment compiler for layout and `AutoMovieCoreModelCompiler.fits` admissions in `declareFurnishing`; no helper hides a calculation.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The source function `AutoMovieArchetypeEnvironmentFurnishing.kitchenKit` declares the refrigerator, counters, range and work-aisle clearances; `AutoMovieArchetypeEnvironmentFurnishing.test.ts` checks one or two cooks accepted and any other count refused, the roles, furnishing and refusals, and `AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts` checks the range top level with its counters across seeds and the work-aisle cook capacity boundary.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Layout data only in the living-room-kit module declaration.

`AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit` returns the declaration result directly from `createLivingRoomKit` (room size, sofa, coffee table, armchairs and bookcase with declared wall/beside relations, clearances and family model sources), with parameter refusals from `fits` admission. It keeps no callback, layout solver, cache or geometric check; the Environment compiler places every piece and judges capacity, clearance and support.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine compiler services are reached for the living-room kit.

The `createLivingRoomKit` path for `AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit` reaches only the model compiler through seat, table and storage declarations, `AutoMovieCoreModelCompiler.fits` for parameter admission, and the Environment compiler for layout; no helper hides a calculation.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The source function `AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit` declares the sofa, coffee table, armchairs and bookcase with wall and beside relations; `AutoMovieArchetypeEnvironmentFurnishing.test.ts` checks the roles, compiler furnishing including both armchairs about the table, refusals and override isolation, and `AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts` checks the bookcase centred on -x, both table gaps, sofa reseeding and armchair spacing.

# src/environments/AutoMovieArchetypeEnvironmentRide.ts#AutoMovieArchetypeEnvironmentRide.coasterCar

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Family model declaration rather than an environment layout.

`AutoMovieArchetypeEnvironmentRide.coasterCar` is a model family factory, not an environment layout; `coasterCarEnvironmentRideArchetype` declares the car's dimensions, parts, connections, sites and physics over `AutoMovieCoreModelCompiler.draw` and `AutoMovieArchetype.compile` and keeps no layout solver, environment callback dispatch, cache or geometric check.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine model-compiler services are reached for the coaster car.

The `coasterCarEnvironmentRideArchetype` path for `AutoMovieArchetypeEnvironmentRide.coasterCar` only assembles the car declaration and calls genuine model-compiler draw and compile services; no compiler-owned calculation is hidden locally.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The source function `AutoMovieArchetypeEnvironmentRide.coasterCar` builds the ride's coaster car model used by a tracked ride; `AutoMovieArchetypeEnvironmentRide.test.ts` reads its boarding surface threshold to anchor a stop at the held car, checks refusal of a missing boarding surface, and check station anchors on a longer track.

# src/environments/AutoMovieArchetypeEnvironmentRide.ts#AutoMovieArchetypeEnvironmentRide.trackedRide

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

Layout data only in the tracked-ride module declaration.

`AutoMovieArchetypeEnvironmentRide.trackedRide` returns the declaration result directly from `declareEnvironmentRide` (path, car model source with rest distance, rail defaults, named station platforms at authored distances and finish data). It keeps no callback, layout solver, cache or geometric check; the Environment compiler computes the path frames, car placement, platforms, support, passages and shared results.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Only genuine compiler services are reached for a tracked ride.

The `declareEnvironmentRide` path for `AutoMovieArchetypeEnvironmentRide.trackedRide` only copies the authored path, car, stops and layout defaults into layout data; the Environment compiler is the sole path that computes placement, rails, platforms and support, and no helper hides a calculation.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The source function `AutoMovieArchetypeEnvironmentRide.trackedRide` declares a path, car model source, rest distance, stops, steel rail finish with metallic 0.55, platforms and station finish; `AutoMovieArchetypeEnvironmentRide.test.ts` checks rest placement along the path, the declared steel rail finish and its compiled metallic and acoustic material, stop anchors at the held car's boarding threshold, one platform per stop, refusal of a missing boarding surface, and carrier, seat and stop anchors on a longer track.
