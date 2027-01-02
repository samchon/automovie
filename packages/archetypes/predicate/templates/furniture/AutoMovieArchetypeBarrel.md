# src/templates/furniture/AutoMovieArchetypeBarrel.ts#AutoMovieArchetypeBarrel.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeBarrel.part` delegates to `src/internal/templates/barrel/part-templates/furniture/declareBarrelPart.ts#declareBarrelPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Contents height constraints are declared symbolically through `AutoMovieArchetypeDraw.constraint` over `height`, `wall` and `contentsDepth`, and optional dynamic contents pass unchanged into `AutoMovieArchetypeFilling.part` with no local solving or simulation. `@automovie/compiler` evaluates symbolic constraints and draws; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared channels; `@automovie/physics` evaluates matter, contact, filling and mass metadata; Motions retains animation timing and paths.

- satisfied: true
