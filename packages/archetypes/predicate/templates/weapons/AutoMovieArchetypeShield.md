# src/templates/weapons/AutoMovieArchetypeShield.ts#AutoMovieArchetypeShield.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeShield.part` delegates to `src/internal/templates/weapons/declareShieldPart.ts#declareShieldPart`, composing `buildAssembly`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame` and `AutoMovieArchetypeMeasure`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Authored `kind`, `model`, `material`, `edge` and reference form/binding data flow symbolically into the emitted assembly with no local solving or simulation. `@automovie/compiler` evaluates symbolic measures and assemblies; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared joints if any; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
