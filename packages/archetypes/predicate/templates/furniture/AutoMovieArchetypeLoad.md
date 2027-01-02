# src/templates/furniture/AutoMovieArchetypeLoad.ts#AutoMovieArchetypeLoad.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeLoad.part` delegates to `src/internal/templates/load/declareLoadPart.ts#declareLoadPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Hand-hold and wall offsets are declared via symbolic `AutoMovieArchetypeMeasure` expressions, and optional `@automovie/interface` `squeeze` yield metadata passes unchanged with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions and assemblies; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared joints if any; `@automovie/physics` evaluates matter, contact, mass and optional squeeze yield metadata; Motions retains animation timing and paths.

- satisfied: true
