# src/templates/weapons/AutoMovieArchetypeWeaponRack.ts#AutoMovieArchetypeWeaponRack.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/weapons/declareWeaponRackPart.ts#declareWeaponRackPart`, composing `base`, `rail`, `backPost` and `frontPost` leaves plus `slot1..slot{slots}` pad sites/support ports and `rail1..rail{slots}` point sites/support ports via `src/internal/templates/weapons/buildAssembly.ts#buildAssembly`. Authored `model` (`medievalExtreme` vs `gladney`), `width`, `depth`, `height`, `slots`, `kg`, `material` and `color` pass unchanged through `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeLocalFrame.turns` and `AutoMovieArchetypeContact`. Geometry, mass allocation and findings remain with the compiler and its geometry and physics owners.

- satisfied: true
