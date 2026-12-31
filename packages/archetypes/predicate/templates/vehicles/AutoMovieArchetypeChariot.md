# src/templates/vehicles/AutoMovieArchetypeChariot.ts#AutoMovieArchetypeChariot.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeChariot.part` delegates once (no parameter initializer) to `src/internal/templates/chariot/declareChariotPart.ts#declareChariotPart`, which fixes `kind: "chariot"` and calls `declareCartPart` under `src/internal/templates/transport/part-templates/land/`. `declareCartPart` composes `cartPlatform`, `cartOnOneAxle` and `cartPole` directly onto `AutoMovieArchetypePart`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `MATERIAL_FINISH`, `defaultPartDrawing`, `placedPort`, `statedCounts` and an assembly-level drawn use, with zero imports from `templates/`, `models/`, or `internal/part-templates/`, zero legacy wrappers, and zero type assertions. Note: `uses.drawn` is retained through the assembly drawn use because `IAutoMoviePartAssembly` has no assembly-level `bindings` field.

- satisfied: true
