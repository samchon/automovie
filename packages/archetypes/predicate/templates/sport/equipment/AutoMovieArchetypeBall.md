# src/templates/sport/equipment/AutoMovieArchetypeBall.ts#AutoMovieArchetypeBall.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates to `src/internal/templates/sport-equipment/declareBallPart.ts#declareBallPart`. The helper composes `@automovie/interface` declarations and public primitives (`AutoMovieArchetypeContact`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMatter`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeUnits`), honoring `sizes: "published" | "specimen"`, custom `form` specs, sport bands/one-sided rules (`golf`, `bowling`, `football`, `basketball`, etc.), `diameter`/`circumference` laws, and `parts` foreign-dimension limits while mapping authored sizes, colours, materials and sites into leaf and assembly declarations. All geometry, draw validation, placement, mass, contact, fit and clearance evaluation is left to the compiler and geometry/physics owners; no local numerical evaluation, tolerance, random draw, fallback repair, alias or store is used.

- satisfied: true
