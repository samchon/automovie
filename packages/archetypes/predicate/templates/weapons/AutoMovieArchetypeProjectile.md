# src/templates/weapons/AutoMovieArchetypeProjectile.ts#AutoMovieArchetypeProjectile.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/weapons/declareProjectilePart.ts#declareProjectilePart`, composing `cartridge`, `arrow`/`bolt` (with optional `head` carrying measured weight from `headKg`/`headMass` and radially placed `vane0..N` using symbolic `AutoMovieArchetypeMeasure.sin`/`cos` with measured weight `ratio(fletching.mass, count)`), or `ball`/`roundShot`/`grenade`/`stone` (with symbolic density `product([1000, gravity])` when `kind === "stone"`, `gravity` is stated and `kg`/`mass` are absent, plus optional drawn-only `fuze`) via `src/internal/templates/weapons/buildAssembly.ts#buildAssembly`. Authored `kind`, `model`, `diameter`, `length`, `head`, `headWidth`, `headKg`, `headMass`, `pinch`, `fuzeRadius`, `gravity`, `kg`, `mass`, `fletching` and `colors` pass unchanged without local solving or hidden calculations. Geometry, mass allocation and findings belong to Compiler, Geometry and Physics.

- satisfied: true
