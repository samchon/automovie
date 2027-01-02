# src/templates/weapons/AutoMovieArchetypePolearm.ts#AutoMovieArchetypePolearm.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypePolearm.part` delegates to `src/internal/templates/weapons/declarePolearmPart.ts#declarePolearmPart`, composing `buildAssembly`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame` and `AutoMovieArchetypeMeasure`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Authored `kind`, `model`, `headKg`/`headMass`, `handle` and `head` inputs resolve cleanly with reference form defaults into symbolic `AutoMovieArchetypeMeasure` expressions with no local solving or simulation. `@automovie/compiler` evaluates symbolic measures and assemblies; `@automovie/geometry` evaluates shapes, frames and placement; `@automovie/kinematics` evaluates declared joints if any; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
