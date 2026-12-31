# src/templates/vehicles/AutoMovieArchetypeRickshaw.ts#AutoMovieArchetypeRickshaw.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeRickshaw.part` delegates once to `src/internal/templates/rickshaw/declareRickshawPart.ts#declareRickshawPart`, which composes only shared `@automovie/interface` values, public `src/primitives/` builders and, where the form is a variant, the public `src/templates/vehicles/` base template. Sizes, symbolic bindings, colors, drawings, slot fillings and faulty numbers pass to the emitted declaration unchanged; only symbolic `AutoMovieArchetypeMeasure` expressions and declared joints, sites, bands and controls are authored, while the compiler and engine owners evaluate geometry, placement, mass, motion, clearance and findings. `src/templates/vehicles/AutoMovieArchetypeRickshaw.part.test.ts` exercises the default declaration, a size change, a symbolic binding through an enclosing draw and a faulty value. Execution, independent review and CI proof remain separate and are not claimed here.

- satisfied: true