# src/templates/weapons/AutoMovieArchetypeStageBayonet.ts#AutoMovieArchetypeStageBayonet.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/weapons/declareBayonetPart.ts#declareBayonetPart`, composing the hollow `socket` tube, `socketSlot` locking slot sized by `slot`, and triangular spine-ridged `blade` extrusion whose `outer` cross-section is built from symbolic `width`, `back` and `ridge` dimensions along `depth: blade`, plus `mount`, `grip` and `tip` sites via `src/internal/templates/weapons/buildAssembly.ts#buildAssembly`. Authored `blade`, `socket`, `barrelRadius`, `crank`, `width`, `back`, `ridge`, `wall`, `slot`, `kg` and `colors` pass unchanged using only symbolic `AutoMovieArchetypeMeasure` expressions. Geometry, mass allocation and findings belong to Compiler, Geometry and Physics.

- satisfied: true
