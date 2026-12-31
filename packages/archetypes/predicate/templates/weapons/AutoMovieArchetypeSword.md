# src/templates/weapons/AutoMovieArchetypeSword.ts#AutoMovieArchetypeSword.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/weapons/declareSwordPart.ts#declareSwordPart`, resolving `model` presets (`crecy`, `regent`, `knight`, `poitiers`, `officer`, `trooper`) from `SWORD_MODELS` before falling back to kind defaults, composing `blade` (using `weight: { type: "measured", kg: input.bladeKg }` when `bladeKg` is supplied and `{ type: "allocated" }` otherwise), `guard`, `grip` (placed below the guard from `-hiltLength` to `0`), `pommel` (at `-hiltLength`), and `edge` (`+X`), optional `falseEdge` (`-X`), `flat` (`+Z`), `grip`, optional `reverseGrip` and `tip` sites via `src/internal/templates/weapons/buildAssembly.ts#buildAssembly`. Authored `kind`, `model`, `bladeLength`, `bladeWidth`, `bladeKg`, `hiltLength`, `kg` and `colors` pass unchanged without local solving or hidden calculations. Geometry, mass allocation and findings belong to Compiler, Geometry and Physics.

- satisfied: true
