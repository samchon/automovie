# src/templates/weapons/AutoMovieArchetypeWeaponRack.ts#AutoMovieArchetypeWeaponRack.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeWeaponRack.part` delegates to `src/internal/templates/weapons/declareWeaponRackPart.ts#declareWeaponRackPart`, composing `buildAssembly`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame` and `AutoMovieArchetypeMeasure`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Slot spacing uses symbolic `AutoMovieArchetypeMeasure` ratios bounded via `AutoMovieArchetypeDraw.limitCount`, and seat/notch dimensions drive the emitted slot pads, drawn base seats and rail notches with no local solving or simulation. `@automovie/compiler` evaluates symbolic measures, draws and limits; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared joints if any; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
