# src/templates/weapons/AutoMovieArchetypeHolster.ts#AutoMovieArchetypeHolster.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeHolster.part` delegates to `src/internal/templates/weapons/declareHolsterPart.ts#declareHolsterPart`, composing `buildAssembly`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame` and `AutoMovieArchetypeMeasure`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Authored `model` ride presets, `strap` dimensions and hinge travel, and quiver/pouch slot counts (bounded via `AutoMovieArchetypeDraw.limitCount` with symbolic `AutoMovieArchetypeMeasure` slot coordinates) pass into the declaration with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions, draws and limits; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates snap and lid hinges; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
