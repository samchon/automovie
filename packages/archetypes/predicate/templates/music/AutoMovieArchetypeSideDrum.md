# src/templates/music/AutoMovieArchetypeSideDrum.ts#AutoMovieArchetypeSideDrum.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeSideDrum.part` delegates to `src/internal/templates/side-drum/declareSideDrumPart.ts#declareSideDrumPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Drum shell, hoop and snare placements use symbolic `AutoMovieArchetypeMeasure` expressions, and default-vs-authored mass selection leaves mass evaluation to `@automovie/compiler` and `@automovie/physics` with no local solving or simulation. `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared controls; Motions retains animation timing and paths.

- satisfied: true
