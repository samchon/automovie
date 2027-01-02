# src/templates/props/AutoMovieArchetypePotLid.ts#AutoMovieArchetypePotLid.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypePotLid.part` delegates to `src/internal/templates/cookingpot/declarePotLidPart.ts#declarePotLidPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. All `COOKING_POT_LID_BUILD` fields including `build.plate` default the lid thickness symbolically without conflicting local constants, with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions and assemblies; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared joints if any; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
