# src/templates/vehicles/AutoMovieArchetypeCart.ts#AutoMovieArchetypeCart.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeCart.part` delegates once (no parameter initializer) to `src/internal/templates/transport/part-templates/land/declareAnyCartPart.ts#declareAnyCartPart`, routing `trolley` to `declareShoppingTrolleyPart`, `wheelbarrow` to `declareWheelbarrowPart`, and all other kinds (`cart`, `rickshaw`, `chariot`, `limber`, `wagon`, `carriage`, `own`) to `declareCartPart`. `declareCartPart` builds directly onto `AutoMovieArchetypePart`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `MATERIAL_FINISH`, `defaultPartDrawing`, `placedPort`, `repeatedRow`, `statedCounts` and an assembly-level drawn use, forwarding authored choices, limits, laws, constraints, counts, couplings, rolling bands, symmetries and drawings unchanged. Public types and constants come from `src/internal/templates/transport/support/AutoMovieArchetypeCart.ts` with zero imports from `models/` or `internal/part-templates/`, zero legacy wrappers, and zero type assertions. Note: `uses.drawn` is retained through the assembly drawn use because `IAutoMoviePartAssembly` has no assembly-level `bindings` field.

- satisfied: true
