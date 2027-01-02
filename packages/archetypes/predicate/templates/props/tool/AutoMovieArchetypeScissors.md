# src/templates/props/tool/AutoMovieArchetypeScissors.ts#AutoMovieArchetypeScissors.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeScissors.part` delegates to `src/internal/templates/scissors/declareScissorsPart.ts#declareScissorsPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Authored `overlap`, `bowHeight`, `screw` and `handedness` flow symbolically into the emitted blade, bow, pivot screw and ring geometry with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions and assemblies; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates the blade pivot hinge; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
