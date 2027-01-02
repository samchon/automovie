# src/templates/weapons/AutoMovieArchetypeLongGun.ts#AutoMovieArchetypeLongGun.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeLongGun.part` delegates to `src/internal/templates/weapons/declareLongGunPart.ts#declareLongGunPart`, composing `buildAssembly`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart` and `AutoMovieArchetypeUnits`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Authored `model` presets, `build` dimensions (`foreEndLength`, `pipeline`, `radius`, `triggerTravel`, `stockWidth`, `stockHeight`) and `lock` parameters (`pipe`, `pipes` bounded via `AutoMovieArchetypeDraw.limitCount`, `band`, `cock`, `frizzen`) flow symbolically into the emitted assembly with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions, draws and limits; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared action and trigger joints; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
