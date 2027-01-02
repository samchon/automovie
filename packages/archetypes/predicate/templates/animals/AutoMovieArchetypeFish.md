# src/templates/animals/AutoMovieArchetypeFish.ts#AutoMovieArchetypeFish.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeFish.part` delegates to `src/internal/templates/aquatic/animal-parts/declareFishPart.ts#declareFishPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Authored `dorsal` indices are declared and bounded via `AutoMovieArchetypeDraw` limits evaluated by `@automovie/compiler` rather than silently dropped, with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions, draws and limits; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates body and fin joints; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
