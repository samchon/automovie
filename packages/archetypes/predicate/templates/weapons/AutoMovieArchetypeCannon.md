# src/templates/weapons/AutoMovieArchetypeCannon.ts#AutoMovieArchetypeCannon.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeCannon.part` delegates to `src/internal/templates/weapons/declareCannonPart.ts#declareCannonPart`, composing `buildAssembly`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure` and `AutoMovieArchetypePart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Wheel offsets, screw/trail heights and vent/primer sites use symbolic `AutoMovieArchetypeMeasure` expressions, forwarding authored model presets, rolling bands, ports, sites and controls unchanged with no local solving or simulation. `@automovie/compiler` evaluates symbolic measures and assemblies; `@automovie/geometry` evaluates shapes, frames and placement; `@automovie/kinematics` evaluates elevation, recoil, traverse and wheel joints; `@automovie/physics` evaluates matter, contact, rolling bands and mass; Motions retains animation timing and paths.

- satisfied: true
