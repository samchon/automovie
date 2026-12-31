# src/templates/weapons/AutoMovieArchetypeWeaponLoop.ts#AutoMovieArchetypeWeaponLoop.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/weapons/declareWeaponLoopPart.ts#declareWeaponLoopPart`, composing the `loop` torus (adding `sides: 4` when `section === "square"`) and `strap` box plus `belt` and `mount` sites via `src/internal/templates/weapons/buildAssembly.ts#buildAssembly`. Authored `kind`, `section`, `aperture`, `length`, `wall`, `strap`, `strapWidth`, `kg` and `color` pass unchanged through `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeLocalFrame` and `AutoMovieArchetypeContact.point`. Geometry, mass allocation and findings stay with the compiler and its geometry and physics owners.

- satisfied: true
