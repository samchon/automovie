# src/templates/props/AutoMovieArchetypeFeedingBottle.ts#AutoMovieArchetypeFeedingBottle.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeFeedingBottle.part` delegates to `src/internal/templates/feeding-bottle/container-parts/declareFeedingBottlePart.ts#declareFeedingBottlePart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Authored `build.wall`, `build.neck`, `build.barrelOpacity`, `build.teat` and `milk.mass`/`milk.level` (bounded via `AutoMovieArchetypeDraw.limitRange`) flow symbolically into the emitted bottle declaration with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions, draws and limits; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared channels; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
