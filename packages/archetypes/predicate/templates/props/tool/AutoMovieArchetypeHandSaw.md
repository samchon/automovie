# src/templates/props/tool/AutoMovieArchetypeHandSaw.ts#AutoMovieArchetypeHandSaw.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/handSaw/declareHandSawPart.ts#declareHandSawPart`. The helper imports only `@automovie/interface` and public `AutoMovieArchetypeBar`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart` and `AutoMovieArchetypePlate`. It declares a toothed blade profile via `AutoMovieArchetypePlate.part` when `teeth` satisfies `draw.limits.teeth` (emitting a plain box without teeth when invalid), omits `root.grip` to forward `handle.grip` when `params.handle` is supplied, and adds `draw.limits` for `teeth`, `length` and `blade`. Geometry and the compiler evaluate solids, mass and findings without local solving or stores.

- satisfied: true
