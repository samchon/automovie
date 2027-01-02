# src/templates/music/AutoMovieArchetypeDrumstick.ts#AutoMovieArchetypeDrumstick.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeDrumstick.part` delegates to `src/internal/templates/drumstick/declareDrumstickPart.ts#declareDrumstickPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Shaft and tip geometry use symbolic `AutoMovieArchetypeMeasure` expressions, and default-vs-authored mass selection leaves mass evaluation to `@automovie/compiler` and `@automovie/physics` with no local solving or simulation. `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared joints if any; Motions retains animation timing and paths.

- satisfied: true
