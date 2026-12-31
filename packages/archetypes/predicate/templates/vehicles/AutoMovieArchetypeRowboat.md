# src/templates/vehicles/AutoMovieArchetypeRowboat.ts#AutoMovieArchetypeRowboat.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeRowboat.part` delegates once (no parameter initializer) to `src/internal/templates/rowboat/declareRowboatPart.ts#declareRowboatPart`, which fixes `kind: "rowboat"` and calls `declareBoatPart` under `src/internal/templates/boat/`. Exposes `CHOICES.model` (`thamesSkiff`, `whitehallSkiff`, `whitehall17`) and `REFERENCE.measurements.whitehall17.draft = 0.15`. Zero imports from `models/` or `internal/part-templates/`. All geometry, mass, oar hang angles, constraints and findings are evaluated by the compiler and engines.

- satisfied: true
