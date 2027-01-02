# src/templates/props/tool/AutoMovieArchetypeWoodworkingTool.ts#AutoMovieArchetypeWoodworkingTool.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeWoodworkingTool.part` delegates to `src/internal/templates/woodworkingTool/declareWoodworkingToolPart.ts#declareWoodworkingToolPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Authored `params.build` (`back`, `button.*`, `butt`, `waist`) and all dimensions (`topInset`, `cornerCut`, `sheetRise`, `caseWall`, `cornerLength`, `cornerHeight`, `bladeCurve`, `hookDrop`, `hookThickness`, `lockPlace`, `lockLength`, `buttonRise`, `buttDiameter`, `waistDiameter`, `shoulderLength`, `bevelLength`) plus compiler-checked `leaves` flow symbolically into the emitted woodworking tool declaration with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions, draws and limits; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates tape and lock slides; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
