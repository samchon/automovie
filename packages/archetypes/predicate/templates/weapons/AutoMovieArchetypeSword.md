# src/templates/weapons/AutoMovieArchetypeSword.ts#AutoMovieArchetypeSword.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeSword.part` delegates to `src/internal/templates/weapons/declareSwordPart.ts#declareSwordPart`, composing `buildAssembly`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame` and `AutoMovieArchetypeMeasure`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Authored `blade`, `hilt`, `build` and per-kind shape geometry (thickness, curve, taper, fuller, cross/disc/cup guard, grip, cap and pommel) flow symbolically into the emitted assembly with no local solving or simulation. `@automovie/compiler` evaluates symbolic measures and assemblies; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared joints if any; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
