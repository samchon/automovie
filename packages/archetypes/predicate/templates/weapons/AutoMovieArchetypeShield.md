# src/templates/weapons/AutoMovieArchetypeShield.ts#AutoMovieArchetypeShield.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/weapons/declareShieldPart.ts#declareShieldPart`, composing `board`, `boss`, `handle`, optional `binding` torus (when `edge === "bound"`, using `colors.binding`) and (for `strapped`) `forearm` leaves plus `face`, `edge`, `grip`, `boss`, `rim-positive-x`, `rim-negative-x`, `slung` and optional `forearm` sites via `src/internal/templates/weapons/buildAssembly.ts#buildAssembly`. Authored `kind`, `edge`, `diameter`, `thickness`, `kg` and `colors` pass unchanged through `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeLocalFrame` and `AutoMovieArchetypeContact`. Geometry, mass allocation and findings stay with the compiler and its geometry and physics owners.

- satisfied: true
