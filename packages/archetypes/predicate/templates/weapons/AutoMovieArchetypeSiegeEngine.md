# src/templates/weapons/AutoMovieArchetypeSiegeEngine.ts#AutoMovieArchetypeSiegeEngine.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeSiegeEngine.part` delegates to `src/internal/templates/weapons/declareSiegeEnginePart.ts#declareSiegeEnginePart`, composing `buildAssembly`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure` and `AutoMovieArchetypePart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Reference and authored frame, arm, axle, counterweight, pouch, cord, hook, winch and release-pin dimensions and hinge ranges flow symbolically into the emitted assembly with no local solving or simulation. `@automovie/compiler` evaluates symbolic measures and assemblies; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates arm, sling, winch and pin controls; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
