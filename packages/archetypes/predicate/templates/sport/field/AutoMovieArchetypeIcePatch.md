# src/templates/sport/field/AutoMovieArchetypeIcePatch.ts#AutoMovieArchetypeIcePatch.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-field/declareIcePatchPart.ts#declareIcePatchPart`, which emits a single `ice` box leaf via `src/internal/templates/sport-field/buildAssembly.ts#buildAssembly` with its upper face at `y = 0`. Authored `width`, `length`, `thickness`, `massKg` and `colors.ice` pass unchanged; mass uses `{ type: "density", kgPerM3: 917 }` when `massKg` is omitted or `{ type: "allocated" }` under `totalKg: massKg` when stated. The `top` contact site is declared via `AutoMovieArchetypeContact.top` at the origin frame. Geometry, mass integration and findings stay with the compiler and its geometry and physics owners.

- satisfied: true
