# src/templates/vehicles/AutoMovieArchetypeTransitBus.ts#AutoMovieArchetypeTransitBus.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeTransitBus.part` delegates once to `src/internal/templates/transport/part-templates/land/declareTransitBusPart.ts#declareTransitBusPart`. The public file and its helpers under `src/internal/templates/transport/` import only `@automovie/interface`, public primitives, public templates, and transport-local helpers with no cycles and no imports from another builder's private directory.

`declareTransitBusPart` merges `build`, `cab`, and `colors` over `TRANSIT_BUS`, `TRANSIT_BUS_CAB`, and `TRANSIT_BUS_COLORS`, binds `insideWidth` symbolically as `build.width - 2 * build.wall`, defaults `aisleWidth` to `middling(TRANSIT_BUS_AISLE_BAND)`, and composes directly onto `AutoMovieArchetypePart`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `MATERIAL_FINISH`, `defaultPartDrawing`, `placedPort`, `asPartUse`, `repeatedRow` and an assembly-level drawn use with the body shell, doors, glazing, cab, steered wheels (`steerWheel`/`steeringRange`), lamps (`vehicleLamps`), repeated seating/wall rows, optional standing rails/straps/stop buttons (`standingRail` / `stopButton`), and optional fare reader (`fareReader === true`), forwarding `drawings` unchanged. Note: `uses.drawn` is retained through the assembly drawn use because `IAutoMoviePartAssembly` has no assembly-level `bindings` field. Zero legacy wrappers and zero type assertions.

- satisfied: true
