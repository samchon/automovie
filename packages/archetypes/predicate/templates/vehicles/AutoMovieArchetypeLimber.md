# src/templates/vehicles/AutoMovieArchetypeLimber.ts#AutoMovieArchetypeLimber.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeLimber.part` delegates once (no parameter initializer) to `src/internal/templates/limber/declareLimberPart.ts#declareLimberPart`, which fixes `kind: "limber"` and calls `declareCartPart` under `src/internal/templates/transport/part-templates/land/`. `declareCartPart` composes `cartChest`, `cartOnOneAxle` and `cartFramePole` directly onto `AutoMovieArchetypePart`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `MATERIAL_FINISH`, `defaultPartDrawing`, `placedPort`, `statedCounts` and `passedOn`, with zero imports from `templates/`, `models/`, or `internal/part-templates/`, zero legacy wrappers, and zero type assertions. Note: `uses.drawn` is retained via `passedOn` because `IAutoMoviePartAssembly` has no assembly-level `bindings` field.

- satisfied: true
