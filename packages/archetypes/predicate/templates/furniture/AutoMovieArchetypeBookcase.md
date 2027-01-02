# src/templates/furniture/AutoMovieArchetypeBookcase.ts#AutoMovieArchetypeBookcase.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeBookcase.part` delegates to `src/internal/templates/bookcase/part-templates/furniture/declareBookcasePart.ts#declareBookcasePart`, composing `AutoMovieArchetypeStorage.part` (`src/internal/templates/storage/declareStoragePart.ts#declareStoragePart`). Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Storage constraints use symbolic coefficients and foreign-key validation is forwarded via `draw.choices.kind` to `@automovie/compiler` with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions, draws and limits; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared joints if any; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
