# src/templates/weapons/AutoMovieArchetypePolearm.ts#AutoMovieArchetypePolearm.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/weapons/declarePolearmPart.ts#declarePolearmPart`, composing the `shaft` tube, optional `head` box (when `headLength !== 0`, using `weight: { type: "measured", kg: input.headMass }` when `headMass` is given and `{ type: "allocated" }` otherwise), and `butt`, `point`, `shaftGrip`, `tip` and optional `grip` sites via `src/internal/templates/weapons/buildAssembly.ts#buildAssembly`. Authored `kind`, `length`, `diameter`, `headLength`, `headWidth`, `headMass`, `gripHeight`, `kg` and `colors` pass unchanged through `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeLocalFrame.facing` and `AutoMovieArchetypeContact`. Geometry, mass allocation and findings stay with the compiler and its geometry and physics owners.

- satisfied: true
