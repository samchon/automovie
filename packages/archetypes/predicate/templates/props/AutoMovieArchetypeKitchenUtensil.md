# src/templates/props/AutoMovieArchetypeKitchenUtensil.ts#AutoMovieArchetypeKitchenUtensil.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeKitchenUtensil.part` delegates to `src/internal/templates/kitchenutensil/declareKitchenUtensilPart.ts#declareKitchenUtensilPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Authored `columns`, `rows`, `slots`, `toothRise`, `toothWidth` and `endLength` inputs are declared via `AutoMovieArchetypeDraw` limits and symbolic `AutoMovieArchetypeMeasure` expressions with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions, draws and limits; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared controls; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
