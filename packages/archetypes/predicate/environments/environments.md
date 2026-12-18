# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.create

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Legacy recipe compiler entry point over the Environment compiler.

`AutoMovieArchetypeEnvironment.create` is the preserved legacy recipe entry point, not a layout declaration: `composeEnvironment` invokes each public recipe item's `use` module once to collect its layout data, copies the stated placement and passes the entries to `AutoMovieCoreEnvironmentCompiler.compile`. All placement, ordering, geometry, support and clearances are computed by the Environment compiler; the helper keeps no local layout solver, cache or check.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine compiler services are reached.

The only compiler path reached is the genuine `AutoMovieCoreEnvironmentCompiler.compile` service; `composeEnvironment` matches compiler findings to entries to retry refused items and hides no moved calculation, solver or local layout check.

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.building

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Layout data only from the declaration helper.

`AutoMovieArchetypeEnvironment.building` returns the preserved public environment module callback; invoking it returns layout data only from `declareEnvironmentBuilding` (levels, rooms, openings, stairs or an exterior mass with stated defaults and door family declarations), and keeps no internal `use` callback, layout solver, cache or check. The Environment compiler computes walls, openings, slabs, stairs, placement, passages, support and shared results.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine compiler services are reached.

The call path reaches only genuine services: `AutoMovieCoreEnvironmentCompiler.compile` for the layout and `AutoMovieCoreModelCompiler.draw`/`compile` through the door family declaration for door models; no helper hides a moved calculation.

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.lift

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Layout data only from the declaration helper.

`AutoMovieArchetypeEnvironment.lift` returns the preserved public environment module callback; invoking it returns layout data only from `declareEnvironmentLift` (stops, rest, gap, landing, wall/shaft/landing data, car/doors/call model sources and call height), and keeps no internal `use` callback, layout solver, cache or check. The Environment compiler computes the shaft, stops, landing placements, passages, support and shared results.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine compiler services are reached.

The call path reaches only genuine services: `AutoMovieCoreEnvironmentCompiler.compile` for the layout and the model compiler through the elevator family declarations; no helper hides a moved calculation, and stop-height checks are delegated to the Environment compiler.

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.passage

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Layout data only from the declaration helper.

`AutoMovieArchetypeEnvironment.passage` returns the preserved public environment module callback; invoking it returns layout data only from `declareEnvironmentPassage` (endpoint anchor names, fitted ends, span form, width, headroom and finish), and keeps no internal `use` callback, layout solver, cache or check. The Environment compiler computes span geometry, route, support and placement.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine compiler services are reached.

The helper only maps authored endpoints and dimensions to layout data and the declaration reaches no hidden calculation; the Environment compiler computes every passage result.

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.model

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Layout data only from the declaration helper.

`AutoMovieArchetypeEnvironment.model` returns the preserved public environment module callback; invoking it returns layout data only from `declareEnvironmentModel` (model source, rigid anchor records, space and prop facts) and keeps no internal `use` callback, layout solver, cache or check. The Environment compiler computes placement, anchor frames, spaces, support and shared results.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine compiler services are reached.

`declareEnvironmentModel` only validates unit-scale anchors for admission through `declareRigidFrame` and copies declaration data; no helper hides a calculation, and the Environment compiler is the sole placement path.

# src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.terrain

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Layout data only from the declaration helper.

`AutoMovieArchetypeEnvironment.terrain` returns the preserved public environment module callback; invoking it returns layout data only from `declareEnvironmentTerrain` (extent, relief, pad/path/water/region/hole/amenity declarations and default finishes, plus planting records whose tree models come from the tree family declaration), and keeps no internal `use` callback, layout solver, cache or check. The Environment compiler computes relief, grading, paths, routes, planting places, support and shared results.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine compiler services are reached.

The declaration and its helpers reach only genuine services: `AutoMovieCoreEnvironmentCompiler.compile` for terrain layout, the model compiler through the tree family declaration, `AutoMovieCoreRandom.deriveSeed` for per-planting seeds, and `AutoMovieCoreMath.linearColorToSrgbHex` for the finish color conversion; no helper hides a moved calculation.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.prop

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Layout data only from the declaration helper.

`AutoMovieArchetypeEnvironmentFurnishing.prop` returns the preserved public environment module callback; invoking it returns layout data only from `createEnvironmentProp` (the model source and the declared prop claims, articulation or asset reference), and keeps no internal `use` callback, layout solver, cache or check. The Environment compiler stages the prop, resolves its anchors, support and shared results.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine compiler services are reached.

The helper only wraps the supplied model source and prop data; no calculation is moved or hidden locally and the Environment compiler computes every staged result.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.cafeKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Layout data only from the declaration helper.

`AutoMovieArchetypeEnvironmentFurnishing.cafeKit` returns the preserved public environment module callback; invoking it returns layout data only from `createCafeKit` (room size, counter, table/chair pieces with declared relations and clearances, and repeated table rows, with model sources from family declarations), and keeps no internal `use` callback, layout solver, cache or check. The Environment compiler places every piece and judges capacity and clearance.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine compiler services are reached.

The call path reaches only genuine services: the model compiler through the table and seat family declarations and the Environment compiler for furnishing layout; no helper hides a moved calculation.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.officeKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Layout data only from the declaration helper.

`AutoMovieArchetypeEnvironmentFurnishing.officeKit` returns the preserved public environment module callback; invoking it returns layout data only from `createOfficeKit` (room size, filing cabinet, bookcase, desk/chair pieces with declared relations and clearances, and repeated desk rows, with model sources from family declarations), and keeps no internal `use` callback, layout solver, cache or check. The Environment compiler places every piece and judges capacity and clearance.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine compiler services are reached.

The call path reaches only genuine services: the model compiler through the table, seat and storage family declarations and the Environment compiler for furnishing layout; no helper hides a moved calculation.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.bedroomKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Layout data only from the declaration helper.

`AutoMovieArchetypeEnvironmentFurnishing.bedroomKit` returns the preserved public environment module callback; invoking it returns layout data only from `createBedroomKit` (room size, bed, wardrobe and chest pieces with wall/next relations and declared clearances, with model sources from family declarations), and keeps no internal `use` callback, layout solver, cache or check. The Environment compiler places every piece and judges capacity and clearance.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine compiler services are reached.

The call path reaches only genuine services: the model compiler through the bed and storage family declarations and the Environment compiler for furnishing layout; the only local admission delegates to `AutoMovieCoreModelCompiler.fits` through `refuseFurnishingGap`, and no helper hides a calculation.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Layout data only from the declaration helper.

`AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom` returns the preserved public environment module callback; invoking it returns layout data only from `createFurnishedRoom` (room size, named pieces, compiler relations and clearances, overrides and kept-clear areas), and keeps no internal `use` callback, layout solver, cache or check. The Environment compiler places every piece, measures rest boxes and judges capacity, clearance, support and shared results.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine compiler services are reached.

Relation admission delegates to the genuine `AutoMovieCoreEnvironmentCompiler.checkRelations` service and dimension/override admission to `AutoMovieCoreModelCompiler.fits`; `declareFurnishing` only maps relations, clearances, overrides and rows into layout data, and no helper hides a local check or calculation.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.gymKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Layout data only from the declaration helper.

`AutoMovieArchetypeEnvironmentFurnishing.gymKit` returns the preserved public environment module callback; invoking it returns layout data only from `createGymKit` (room size and repeated bench/dumbbell station rows with declared relations and clearances, with model sources from family declarations), and keeps no internal `use` callback, layout solver, cache or check. The Environment compiler places every piece and judges capacity and clearance.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine compiler services are reached.

The call path reaches only genuine services: the model compiler through the load-model family declarations and the Environment compiler for furnishing layout; no helper hides a moved calculation.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.kitchenKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Layout data only from the declaration helper.

`AutoMovieArchetypeEnvironmentFurnishing.kitchenKit` returns the preserved public environment module callback; invoking it returns layout data only from `createKitchenKit` (room size, refrigerator, counters and range with declared wall/next relations and work-aisle clearances, with model sources from family declarations), and keeps no internal `use` callback, layout solver, cache or check. The Environment compiler places the run and judges capacity, clearance and support.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine compiler services are reached.

The call path reaches only genuine services: the model compiler through the appliance and table family declarations and the Environment compiler for furnishing layout; the local cook-count admission is an authored parameter refusal, and no helper hides a calculation.

# src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Layout data only from the declaration helper.

`AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit` returns the preserved public environment module callback; invoking it returns layout data only from `createLivingRoomKit` (room size, sofa, coffee table, armchairs and bookcase with declared wall/beside relations and clearances, with model sources from family declarations), and keeps no internal `use` callback, layout solver, cache or check. The Environment compiler places every piece and judges capacity, clearance and support.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine compiler services are reached.

The call path reaches only genuine services: the model compiler through the seat, table and storage family declarations and the Environment compiler for furnishing layout; the only admission delegates to `AutoMovieCoreModelCompiler.fits` through `refuseFurnishingGap`, and no helper hides a calculation.

# src/environments/AutoMovieArchetypeEnvironmentRide.ts#AutoMovieArchetypeEnvironmentRide.coasterCar

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Family model declaration rather than an environment layout.

`AutoMovieArchetypeEnvironmentRide.coasterCar` is a model family factory, not an environment layout; its declaration carries the car's dimensions, parts, connections, sites, materials and mass properties and delegates drawing, derivation and compilation to `AutoMovieCoreModelCompiler` and `AutoMovieArchetype.compile`. No layout solver, `use` callback dispatch, cache or check is kept here.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine model-compiler services are reached.

The helper `coasterCarEnvironmentRideArchetype` only assembles the declaration and calls genuine model-compiler draw and compile services; no compiler-owned calculation is hidden locally.

# src/environments/AutoMovieArchetypeEnvironmentRide.ts#AutoMovieArchetypeEnvironmentRide.trackedRide

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary Layout data only from the declaration helper.

`AutoMovieArchetypeEnvironmentRide.trackedRide` returns the preserved public environment module callback; invoking it returns layout data only from `declareEnvironmentRide` (path, car model source with rest distance, rail defaults, named station platforms at authored distances and finish data), and keeps no internal `use` callback, layout solver, cache or check. The Environment compiler computes the path frames, car placement, platforms, support, passages and shared results.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation Only genuine compiler services are reached.

The helper only copies the authored path, car, stops and layout defaults into layout data; the Environment compiler is the only path that computes placement, rails, platforms and support.
