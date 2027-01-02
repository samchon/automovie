# src/templates/furniture/AutoMovieArchetypeMattress.ts#AutoMovieArchetypeMattress.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeMattress.part` delegates to `src/internal/templates/mattress/declareMattressPart.ts#declareMattressPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Flap proportions are declared symbolically through `AutoMovieArchetypeMeasure` and `AutoMovieArchetypeDraw`, and optional `@automovie/interface` `squeeze` yield metadata passes unchanged with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions and draws; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates foot-lift hinges; `@automovie/physics` evaluates matter, contact, mass and optional squeeze yield metadata; Motions retains animation timing and paths.

- satisfied: true
