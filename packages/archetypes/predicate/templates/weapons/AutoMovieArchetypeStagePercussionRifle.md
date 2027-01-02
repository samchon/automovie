# src/templates/weapons/AutoMovieArchetypeStagePercussionRifle.ts#AutoMovieArchetypeStagePercussionRifle.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeStagePercussionRifle.part` delegates to `src/internal/templates/weapons/declarePercussionRiflePart.ts#declarePercussionRiflePart`, composing `buildAssembly`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure` and `AutoMovieArchetypePart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Authored `build` and `lock` overrides flow symbolically into the emitted assembly, using allocated reference mass for the default rifle or stated `kg` and material densities when geometry is modified so `@automovie/compiler` and `@automovie/physics` evaluate mass without local calculation or simulation. `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates cock, ramrod and trigger controls; Motions retains animation timing and paths.

- satisfied: true
