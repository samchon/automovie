# src/primitives/media/AutoMovieArchetypeSheet.ts#AutoMovieArchetypeSheet.part

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`AutoMovieArchetypeSheet.part` delegates its declaration through `src/internal/primitives/sheet/declareSheetPart.ts#declareSheetPart` and `src/internal/primitives/sheet/sheetLeaf.ts#sheetLeaf`. The recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Authored sheet dimensions, fabric, grain direction and optional openings pass unchanged into the emitted `@automovie/interface` `yields` leaf declaration with no local solver, tolerances, random draws or physics simulation. `@automovie/compiler` compiles the declaration; `@automovie/geometry` evaluates shapes, frames and placement; `@automovie/kinematics` evaluates declared joints and ranges; `@automovie/physics` evaluates declared sheet yield metadata when requested; Motions retains animation timing and paths.

- satisfied: true

# src/primitives/media/AutoMovieArchetypeSheet.ts#AutoMovieArchetypeSheet.loose

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`AutoMovieArchetypeSheet.loose` delegates its declaration through `src/internal/primitives/sheet/declareSheetLoose.ts#declareSheetLoose` and `src/internal/primitives/sheet/sheetLeaf.ts#sheetLeaf`. The recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Authored loose sheet dimensions, fabric, grain direction and optional openings pass unchanged into the emitted `@automovie/interface` `yields` leaf declaration with no local solver, tolerances, random draws or physics simulation. `@automovie/compiler` compiles the declaration; `@automovie/geometry` evaluates shapes, frames and placement; `@automovie/kinematics` evaluates declared joints and ranges; `@automovie/physics` evaluates declared sheet yield metadata when requested; Motions retains animation timing and paths.

- satisfied: true
