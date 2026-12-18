# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.create

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Preserved legacy recipe entry point over the Environment compiler, not a layout declaration.

`AutoMovieArchetypeEnvironment.create` is the preserved recipe entry point: `composeEnvironment` invokes each public recipe item's `use` module callback once to obtain its layout data, copies the stated placement and passes the entries to `AutoMovieCoreEnvironmentCompiler.compile`. All placement, ordering, geometry, support and clearances are computed by the Environment compiler; the helper keeps no local layout solver, local cache or geometric check, and rigid-frame admission only rejects a scaled recipe frame.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only the genuine Environment compiler computes the recipe's place.

The `composeEnvironment` path for `AutoMovieArchetypeEnvironment.create` reaches only the genuine `AutoMovieCoreEnvironmentCompiler.compile` service and matches its findings back to refused entries; no helper hides a moved calculation, local solver or cache.

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.building

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Layout data only in the building module declaration.

`AutoMovieArchetypeEnvironment.building` returns the preserved public environment module callback; when invoked, its admitted value is layout data only from `declareEnvironmentBuilding` (levels, rooms, openings, stairs or an exterior mass, defaults and door family declarations), with refusals limited to model-compiler door admission. It keeps no internal `use` callback, layout solver, cache or geometric check; the Environment compiler computes walls, openings, slabs, stairs, placement, passages, support and shared results.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine compiler services are reached for a building.

The `declareEnvironmentBuilding` path for `AutoMovieArchetypeEnvironment.building` reaches only the genuine Environment compiler for layout and the model compiler for door declarations; no helper hides a moved calculation, local solver or cache.

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.lift

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Layout data only in the lift module declaration.

`AutoMovieArchetypeEnvironment.lift` returns the preserved public environment module callback; when invoked, its admitted value is layout data only from `declareEnvironmentLift` (stops, rest, gap, landing, wall/shaft/landing data, car/doors/call model sources and call height), with refusals limited to elevator model admission. It keeps no internal `use` callback, layout solver, cache or geometric check; the Environment compiler computes the shaft, stops, landing placements, passages, support and shared results.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine compiler services are reached for a lift.

The `declareEnvironmentLift` path for `AutoMovieArchetypeEnvironment.lift` reaches only the genuine Environment compiler for layout and the model compiler through the elevator family declarations; stop-height validation is left to the Environment compiler and no helper hides a calculation.

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.passage

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Layout data only in the passage module declaration.

`AutoMovieArchetypeEnvironment.passage` returns the preserved public environment module callback; when invoked, its admitted value is layout data only from `declareEnvironmentPassage` (endpoint names, fitted ends, span form, width, headroom and finish). It keeps no internal `use` callback, layout solver, cache or geometric check; the Environment compiler computes span placement, geometry, routes and support.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine compiler services are reached for a passage.

The `declareEnvironmentPassage` path for `AutoMovieArchetypeEnvironment.passage` only maps authored endpoints and dimensions to layout data; no helper hides a calculation, and the Environment compiler computes every span result.

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.model

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Layout data only in the model module declaration.

`AutoMovieArchetypeEnvironment.model` returns the preserved public environment module callback; when invoked, its admitted value is layout data only from `declareEnvironmentModel` (model source, rigid anchor records, space and prop facts), with refusals limited to non-unit-scale anchor admission. It keeps no internal `use` callback, layout solver, cache or geometric check; the Environment compiler computes placement, anchor frames, spaces, support and shared results.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine compiler services are reached for a model entry.

The `declareEnvironmentModel` path for `AutoMovieArchetypeEnvironment.model` only admits unit-scale anchors through `declareRigidFrame` and copies declaration data; no helper hides a calculation, and the Environment compiler is the sole placement path.

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.terrain

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Layout data only in the terrain module declaration.

`AutoMovieArchetypeEnvironment.terrain` returns the preserved public environment module callback; when invoked, its admitted value is layout data only from `declareEnvironmentTerrain` (extent, relief, pad/path/water/region/hole/amenity declarations and default finishes, plus planting records whose tree models come from the tree family declaration). It keeps no internal `use` callback, layout solver, cache or geometric check; the Environment compiler computes relief, grading, paths, routes, planting places, support and shared results.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine compiler services are reached for terrain.

The `declareEnvironmentTerrain` path for `AutoMovieArchetypeEnvironment.terrain` reaches only genuine services: the Environment compiler for terrain layout, the model compiler through tree declarations, `AutoMovieCoreRandom.deriveNumericSeed` via `deriveArchetypeSeed` for per-planting seeds, and `AutoMovieCoreMath.linearColorToSrgbHex` for finish color conversion.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.prop

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Layout data only in the prop module declaration.

`AutoMovieArchetypeEnvironmentFurnishing.prop` returns the preserved public environment module callback; when invoked, its admitted value is layout data only from `createEnvironmentProp` (the model source and declared prop claims, articulation or asset reference). It keeps no internal `use` callback, layout solver, cache or geometric check; the Environment compiler stages the prop and resolves its anchors, support and shared results.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine compiler services are reached for a prop.

The `createEnvironmentProp` path for `AutoMovieArchetypeEnvironmentFurnishing.prop` only wraps the supplied model source and prop data; no helper hides a calculation, and the Environment compiler computes every staged result.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.cafeKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Layout data only in the cafe-kit module declaration.

`AutoMovieArchetypeEnvironmentFurnishing.cafeKit` returns the preserved public environment module callback; when invoked, its admitted value is layout data only from `createCafeKit` (room size, counter, table/chair pieces and repeated table rows with declared relations, clearances and family model sources). It keeps no internal `use` callback, layout solver, cache or geometric check; the Environment compiler places every piece and judges capacity, clearance and support.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine compiler services are reached for the cafe kit.

The `createCafeKit` path for `AutoMovieArchetypeEnvironmentFurnishing.cafeKit` reaches only the model compiler through table and seat declarations plus the Environment compiler for layout and `AutoMovieCoreModelCompiler.fits` admissions in `declareFurnishing`; no helper hides a calculation.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.officeKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Layout data only in the office-kit module declaration.

`AutoMovieArchetypeEnvironmentFurnishing.officeKit` returns the preserved public environment module callback; when invoked, its admitted value is layout data only from `createOfficeKit` (room size, filing cabinet, bookcase, desk/chair pieces and repeated desk rows with declared relations, clearances and family model sources). It keeps no internal `use` callback, layout solver, cache or geometric check; the Environment compiler places every piece and judges capacity, clearance and support.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine compiler services are reached for the office kit.

The `createOfficeKit` path for `AutoMovieArchetypeEnvironmentFurnishing.officeKit` reaches only the model compiler through table, seat and storage declarations plus the Environment compiler for layout and `AutoMovieCoreModelCompiler.fits` admissions in `declareFurnishing`; no helper hides a calculation.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.bedroomKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Layout data only in the bedroom-kit module declaration.

`AutoMovieArchetypeEnvironmentFurnishing.bedroomKit` returns the preserved public environment module callback; when invoked, its admitted value is layout data only from `createBedroomKit` (room size, bed, wardrobe and chest pieces with wall/next relations, clearances and family model sources), with parameter refusals from `fits` admission. It keeps no internal `use` callback, layout solver, cache or geometric check; the Environment compiler places every piece and judges capacity, clearance and support.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine compiler services are reached for the bedroom kit.

The `createBedroomKit` path for `AutoMovieArchetypeEnvironmentFurnishing.bedroomKit` reaches only the model compiler through bed and storage declarations, `AutoMovieCoreModelCompiler.fits` for parameter admission, and the Environment compiler for layout; no helper hides a calculation.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Layout data only in the furnished-room module declaration.

`AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom` returns the preserved public environment module callback; when invoked, its admitted value is layout data only from `createFurnishedRoom` (room size, named pieces, compiler relations and clearances, overrides and kept-clear areas), with relation refusals delegated to the compiler's relation admission. It keeps no internal `use` callback, layout solver, cache or geometric check; the Environment compiler places every piece, measures rest boxes and judges capacity, clearance, support and shared results.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine compiler services are reached for a furnished room.

The `createFurnishedRoom` path for `AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom` reaches the genuine `AutoMovieCoreEnvironmentCompiler.checkRelations` service for active relations and `AutoMovieCoreModelCompiler.fits` for dimension and row admission; `declareFurnishing` only maps relations, clearances, overrides and rows to layout data and hides no check or calculation.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.gymKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Layout data only in the gym-kit module declaration.

`AutoMovieArchetypeEnvironmentFurnishing.gymKit` returns the preserved public environment module callback; when invoked, its admitted value is layout data only from `createGymKit` (room size and repeated bench/dumbbell station rows with declared relations, clearances and family model sources). It keeps no internal `use` callback, layout solver, cache or geometric check; the Environment compiler places every piece and judges capacity, clearance and support.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine compiler services are reached for the gym kit.

The `createGymKit` path for `AutoMovieArchetypeEnvironmentFurnishing.gymKit` reaches only the model compiler through load-model declarations plus the Environment compiler for layout and `AutoMovieCoreModelCompiler.fits` admissions in `declareFurnishing`; no helper hides a calculation.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.kitchenKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Layout data only in the kitchen-kit module declaration.

`AutoMovieArchetypeEnvironmentFurnishing.kitchenKit` returns the preserved public environment module callback; when invoked, its admitted value is layout data only from `createKitchenKit` (room size, refrigerator, counters and range with declared wall/next relations, work-aisle clearances and family model sources), with a local parameter refusal for a cook count outside 1 or 2. It keeps no internal `use` callback, layout solver, cache or geometric check; the Environment compiler places the run and judges capacity, clearance and support.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine compiler services are reached for the kitchen kit.

The `createKitchenKit` path for `AutoMovieArchetypeEnvironmentFurnishing.kitchenKit` reaches only the model compiler through appliance and table declarations plus the Environment compiler for layout and `AutoMovieCoreModelCompiler.fits` admissions in `declareFurnishing`; no helper hides a calculation.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Layout data only in the living-room-kit module declaration.

`AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit` returns the preserved public environment module callback; when invoked, its admitted value is layout data only from `createLivingRoomKit` (room size, sofa, coffee table, armchairs and bookcase with declared wall/beside relations, clearances and family model sources), with parameter refusals from `fits` admission. It keeps no internal `use` callback, layout solver, cache or geometric check; the Environment compiler places every piece and judges capacity, clearance and support.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine compiler services are reached for the living-room kit.

The `createLivingRoomKit` path for `AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit` reaches only the model compiler through seat, table and storage declarations, `AutoMovieCoreModelCompiler.fits` for parameter admission, and the Environment compiler for layout; no helper hides a calculation.

# src/environments/AutoMovieArchetypeEnvironmentRide.ts#AutoMovieArchetypeEnvironmentRide.coasterCar

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Family model declaration rather than an environment layout.

`AutoMovieArchetypeEnvironmentRide.coasterCar` is a model family factory, not an environment layout; `coasterCarEnvironmentRideArchetype` declares the car's dimensions, parts, connections, sites and physics over `AutoMovieCoreModelCompiler.draw` and `AutoMovieArchetype.compile` and keeps no layout solver, `use` callback dispatch, cache or geometric check.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine model-compiler services are reached for the coaster car.

The `coasterCarEnvironmentRideArchetype` path for `AutoMovieArchetypeEnvironmentRide.coasterCar` only assembles the car declaration and calls genuine model-compiler draw and compile services; no compiler-owned calculation is hidden locally.

# src/environments/AutoMovieArchetypeEnvironmentRide.ts#AutoMovieArchetypeEnvironmentRide.trackedRide

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Layout data only in the tracked-ride module declaration.

`AutoMovieArchetypeEnvironmentRide.trackedRide` returns the preserved public environment module callback; when invoked, its admitted value is layout data only from `declareEnvironmentRide` (path, car model source with rest distance, rail defaults, named station platforms at authored distances and finish data). It keeps no internal `use` callback, layout solver, cache or geometric check; the Environment compiler computes the path frames, car placement, platforms, support, passages and shared results.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine compiler services are reached for a tracked ride.

The `declareEnvironmentRide` path for `AutoMovieArchetypeEnvironmentRide.trackedRide` only copies the authored path, car, stops and layout defaults into layout data; the Environment compiler is the sole path that computes placement, rails, platforms and support, and no helper hides a calculation.
