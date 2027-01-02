# src/templates/weapons/AutoMovieArchetypePracticeBaton.ts#AutoMovieArchetypePracticeBaton.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypePracticeBaton.part` delegates to `src/internal/templates/weapons/declarePracticeBatonPart.ts#declarePracticeBatonPart`, composing `buildAssembly`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure` and `AutoMovieArchetypeUnits`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Reference inch dimensions use symbolic `AutoMovieArchetypeMeasure.product` with `AutoMovieArchetypeUnits.INCH`, and stated `kg` or model density metadata pass directly into the emitted assembly with no local solving or simulation. `@automovie/compiler` evaluates symbolic measures and assemblies; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared joints if any; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
