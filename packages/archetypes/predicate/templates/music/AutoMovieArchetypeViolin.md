# src/templates/music/AutoMovieArchetypeViolin.ts#AutoMovieArchetypeViolin.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeViolin.part` delegates to `src/internal/templates/violin/declareViolinPart.ts#declareViolinPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Host `Math.abs` and local scale/plate arithmetic were replaced with symbolic `AutoMovieArchetypeMeasure` expressions, foreign-key validation is forwarded via `draw` to `@automovie/compiler`, and default-vs-authored mass selection leaves mass evaluation to `@automovie/compiler` and `@automovie/physics` with no local solving or simulation. `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared pegs and controls; Motions retains animation timing and paths.

- satisfied: true
