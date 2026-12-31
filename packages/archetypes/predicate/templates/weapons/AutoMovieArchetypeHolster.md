# src/templates/weapons/AutoMovieArchetypeHolster.ts#AutoMovieArchetypeHolster.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/weapons/declareHolsterPart.ts#declareHolsterPart`, composing hollow `body` sized by `length - exposed`, interior `lining` sized by `thickness` and `wall` using `colors.lining`, belt `loop` offset vertically by `ride` (matching `belt` and `mount` sites), plus kind-specific `flap`/`strap` (`holster`), hollow `throat` and `mouth` site (`scabbard`/`sheath`), numbered `slot1..N` sites (`quiver`/`pouch`) and hinged `lid` (`pouch`) via `src/internal/templates/weapons/buildAssembly.ts#buildAssembly`. Authored `kind`, `ride`, `length`, `width`, `depth`, `thickness`, `wall`, `exposed`, `loopThickness`, `loopHeight`, `loopWidth`, `strap`, `slots`, `kg` and `colors.body`/`colors.throat`/`colors.lining` pass unchanged with only symbolic `AutoMovieArchetypeMeasure` expressions. Geometry, mass allocation and findings belong to Compiler, Geometry and Physics.

- satisfied: true
