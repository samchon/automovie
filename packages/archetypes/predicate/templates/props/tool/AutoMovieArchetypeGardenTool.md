# src/templates/props/tool/AutoMovieArchetypeGardenTool.ts#AutoMovieArchetypeGardenTool.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeGardenTool.part` delegates to `src/internal/templates/gardenTool/declareGardenToolPart.ts#declareGardenToolPart`, `declareHandTrowelPart`, `declarePruningShearsPart`, `buildNurseryPot` and `buildRootedShoot`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Authored `steelDensity`, `potDensity`, `gripCut`, `tangOuter` and `tangInner` flow into tool and pot declarations, and `buildRootedShoot` declares every `whorl.count` via `AutoMovieArchetypeDraw.limitCount` with symbolic `AutoMovieArchetypeMeasure` bearings and no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions, draws and limits; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates shears hinges; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
