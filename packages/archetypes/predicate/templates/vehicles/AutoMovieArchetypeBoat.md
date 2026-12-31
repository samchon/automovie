# src/templates/vehicles/AutoMovieArchetypeBoat.ts#AutoMovieArchetypeBoat.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeBoat.part` delegates once (no parameter initializer) to `src/internal/templates/boat/declareBoatPart.ts#declareBoatPart`, using only `@automovie/interface` types and public primitives `AutoMovieArchetypePart`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeMatter` and `AutoMovieArchetypeUnits`. All boat constants, helpers and hull/oar builders live in `src/internal/templates/boat/{types,boatConstants,boatHelpers,declareBoatHullPart,declareBoatPart}.ts` with zero imports from `models/`, `internal/part-templates/` or other builders.

It restores `rowboat` (`thamesSkiff`, `whitehallSkiff`, `whitehall17` with awaited `draft` or `measurements.whitehall17.draft`, plus `"specimen"`), `canoe` (`prospector16`, `discovery169`, `spiritII`, `minnesotaII` with all layups, plus `"specimen"`), `launch` (counted `thwarts` group with `childPorts`), `own` (`form`, optional `name`), `INamedParams`, `oars` (`fitted`/`none`, keeping unused stated dimensions visible for unread-size diagnostics), `BOAT_LAWS`, `oarHang`, `levelOars`, `listBoatConstraints`, `colors`, `drawings`, mirror symmetry enabled when `lockStep` is zero, and `uses.drawn` (`{ draw, bindings }`). All geometry, lofting, placement, mass, constraint and finding evaluation belongs to the compiler and engines. Note: `as unknown as Named` remains on `Object.fromEntries` symbolic key map assembly.

- satisfied: true
