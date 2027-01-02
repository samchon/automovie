# src/templates/weapons/AutoMovieArchetypePell.ts#AutoMovieArchetypePell.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypePell.part` delegates to `src/internal/templates/weapons/declarePellPart.ts#declarePellPart`, composing `buildAssembly`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame` and `AutoMovieArchetypeMeasure`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. The four stand feet and braces use authored placement coordinates and symbolic `AutoMovieArchetypeMeasure` heights without local coordinate arithmetic, solvers or simulation. `@automovie/compiler` evaluates symbolic measures and assemblies; `@automovie/geometry` evaluates shapes, frames and placement; `@automovie/kinematics` evaluates declared joints if any; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
