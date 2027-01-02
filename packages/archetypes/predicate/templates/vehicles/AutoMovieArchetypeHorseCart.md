# src/templates/vehicles/AutoMovieArchetypeHorseCart.ts#AutoMovieArchetypeHorseCart.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeHorseCart.part` delegates once (no parameter initializer) to `src/internal/templates/horseCart/declareHorseCartPart.ts#declareHorseCartPart`, which fixes `kind: "cart"` and calls `declareCartPart` under `src/internal/templates/transport/part-templates/land/`. `declareCartPart` composes `cartBench`, `cartOnOneAxle` and `cartHarnessShafts` directly onto `AutoMovieArchetypePart`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `MATERIAL_FINISH`, `defaultPartDrawing`, `placedPort`, `statedCounts` and an assembly-level drawn use, with zero imports from `templates/`, `models/`, or `internal/part-templates/`, zero legacy wrappers, and zero type assertions. Note: `uses.drawn` is retained through the assembly drawn use because `IAutoMoviePartAssembly` has no assembly-level `bindings` field.

- satisfied: true
