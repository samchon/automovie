# src/templates/music/AutoMovieArchetypeCello.ts#AutoMovieArchetypeCello.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeCello.part` delegates to `src/internal/templates/cello/declareCelloPart.ts#declareCelloPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Plate shares, growth scales and string/position ratios are declared via symbolic `AutoMovieArchetypeMeasure` expressions, foreign-key validation is forwarded via `draw.fixed` to `@automovie/compiler`, and default-vs-authored mass selection leaves mass evaluation to `@automovie/compiler` and `@automovie/physics` with no local solving or simulation. `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared joints and pegs; Motions retains animation timing and paths.

- satisfied: true
