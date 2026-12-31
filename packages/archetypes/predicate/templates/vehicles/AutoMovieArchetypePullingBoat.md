# src/templates/vehicles/AutoMovieArchetypePullingBoat.ts#AutoMovieArchetypePullingBoat.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypePullingBoat.part` delegates once (no parameter initializer) to `src/internal/templates/pullingBoat/declarePullingBoatPart.ts#declarePullingBoatPart`, which fixes `kind: "launch"` and calls `declareBoatPart` under `src/internal/templates/boat/`. Supports counted `thwarts`, sweep oars (`oars: "fitted" | "none"`), `colors`, `drawings` and symbolic bindings. Zero imports from `models/` or `internal/part-templates/`. All geometry, mass, constraints and findings are evaluated by the compiler and engines.

- satisfied: true
