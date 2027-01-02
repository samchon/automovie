# src/templates/weapons/AutoMovieArchetypeProjectile.ts#AutoMovieArchetypeProjectile.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeProjectile.part` delegates to `src/internal/templates/weapons/declareProjectilePart.ts#declareProjectilePart`, composing `buildAssembly`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame` and `AutoMovieArchetypeMeasure`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Fletching radial offsets, vane angular stations and per-vane mass use symbolic `AutoMovieArchetypeMeasure` expressions with compiler-checked `fletchingCount` limits via `AutoMovieArchetypeDraw.limitCount`, and stone specific-gravity density uses symbolic `AutoMovieArchetypeMeasure.product([1000, input.gravity])` with no local solving or simulation. `@automovie/compiler` evaluates symbolic measures, draws and limits; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared joints if any; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
