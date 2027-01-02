# src/templates/weapons/AutoMovieArchetypeStageBayonet.ts#AutoMovieArchetypeStageBayonet.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeStageBayonet.part` delegates to `src/internal/templates/weapons/declareBayonetPart.ts#declareBayonetPart`, composing `buildAssembly`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame` and `AutoMovieArchetypeMeasure`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Socket clearance (`gap`), crank neck (`crankHeight`), slot clearance (`slotEnd`) and blade extrusion dimensions flow symbolically into the emitted assembly with no local solving or simulation. `@automovie/compiler` evaluates symbolic measures and assemblies; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared joints if any; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
