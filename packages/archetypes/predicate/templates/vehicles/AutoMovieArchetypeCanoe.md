# src/templates/vehicles/AutoMovieArchetypeCanoe.ts#AutoMovieArchetypeCanoe.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeCanoe.part` delegates once (no parameter initializer) to `src/internal/templates/canoe/declareCanoePart.ts#declareCanoePart`, which fixes `kind: "canoe"` and calls `declareBoatPart` under `src/internal/templates/boat/`. Exposes `CHOICES.model` (`prospector16`, `discovery169`, `spiritII`, `minnesotaII`) and all catalog layup masses. Zero imports from `models/` or `internal/part-templates/`. All geometry, mass, constraints and findings are evaluated by the compiler and engines.

- satisfied: true
