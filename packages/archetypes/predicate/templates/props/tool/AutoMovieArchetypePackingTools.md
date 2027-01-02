# src/templates/props/tool/AutoMovieArchetypePackingTools.ts#AutoMovieArchetypePackingTools.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypePackingTools.part` delegates to `src/internal/templates/packingTools/declarePackingToolPart.ts#declarePackingToolPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Authored `teeth` (bounded via `AutoMovieArchetypeDraw.limitCount`), `build` entries and dimensions (`leadLength`, `tapeThickness`, `cutterDepth`, `cutterThickness`, `cornerCut`, `channelHeight`, `slitWidth`, `axleDiameter`, `pinDiameter`) flow symbolically into tool geometry and draw declarations with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions, draws and limits; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates tape reel and blade slide controls; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
