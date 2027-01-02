# src/primitives/garment/AutoMovieArchetypeGarmentFabric.ts#AutoMovieArchetypeGarmentFabric.declare

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`AutoMovieArchetypeGarmentFabric.declare` delegates to `src/internal/primitives/garment-fabric/declareFabric.ts#declareFabric`, merging authored fabric overrides with declarative reference presets in `src/internal/primitives/garment-fabric/FABRIC_PRESETS.ts#FABRIC_PRESETS` and source provenance in `src/internal/primitives/garment-fabric/FABRIC_SOURCES.ts#FABRIC_SOURCES`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles, executes no local cloth solver or numeric calculation, and emits pure `@automovie/interface` garment fabric metadata unchanged. `@automovie/compiler` compiles the declaration; `@automovie/geometry` evaluates shapes and cuts; `@automovie/physics` evaluates declared fabric metadata only when requested; Motions retains animation timing and paths.

- satisfied: true
