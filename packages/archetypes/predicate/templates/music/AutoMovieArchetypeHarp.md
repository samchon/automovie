# src/templates/music/AutoMovieArchetypeHarp.ts#AutoMovieArchetypeHarp.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeHarp.part` delegates to `src/internal/templates/harp/declareHarpPart.ts#declareHarpPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Neck arch interpolation and string stations are declared via symbolic `AutoMovieArchetypeMeasure` expressions, and default-vs-authored mass selection leaves mass evaluation to `@automovie/compiler` and `@automovie/physics` with no local solving or simulation. `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared joints and pedals; Motions retains animation timing and paths.

- satisfied: true
