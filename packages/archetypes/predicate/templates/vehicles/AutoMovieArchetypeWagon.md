# src/templates/vehicles/AutoMovieArchetypeWagon.ts#AutoMovieArchetypeWagon.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeWagon.part` delegates once to `src/internal/templates/transport/part-templates/land/declareCartPart.ts#declareCartPart` with `kind: "wagon"` via the `AutoMovieArchetypeCart` support contract. `declareCartPart` composes `cartBed` and `cartOnTwoAxles` directly onto `AutoMovieArchetypePart`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `MATERIAL_FINISH`, `defaultPartDrawing`, `placedPort`, `statedCounts` and an assembly-level drawn use, forwarding authored choices, limits, laws, constraints, counts, couplings, rolling bands, symmetries and drawings unchanged. Zero imports from `models/` or `internal/part-templates/`, zero legacy wrappers, and zero type assertions. Note: `uses.drawn` is retained through the assembly drawn use because `IAutoMoviePartAssembly` has no assembly-level `bindings` field.

- satisfied: true
