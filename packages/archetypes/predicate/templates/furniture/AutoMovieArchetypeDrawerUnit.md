# src/templates/furniture/AutoMovieArchetypeDrawerUnit.ts#AutoMovieArchetypeDrawerUnit.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeDrawerUnit.part` delegates to `src/internal/templates/drawer-unit/declareDrawerUnitPart.ts#declareDrawerUnitPart`, composing `AutoMovieArchetypeStorage.part` (`src/internal/templates/storage/declareStoragePart.ts#declareStoragePart`). Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Storage constraints use symbolic coefficients and foreign-key validation is forwarded via `draw.choices.kind` to `@automovie/compiler` with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions, draws and limits; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates drawer slides; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
