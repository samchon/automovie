# src/templates/music/AutoMovieArchetypeViolinBow.ts#AutoMovieArchetypeViolinBow.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeViolinBow.part` delegates to `src/internal/templates/violin-bow/declareViolinBowPart.ts#declareViolinBowPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Stick, frog and hair geometry use symbolic `AutoMovieArchetypeMeasure` expressions, and default-vs-authored mass selection leaves mass evaluation to `@automovie/compiler` and `@automovie/physics` with no local solving or simulation. `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared screw controls; Motions retains animation timing and paths.

- satisfied: true
