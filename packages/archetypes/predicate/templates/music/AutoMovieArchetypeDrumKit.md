# src/templates/music/AutoMovieArchetypeDrumKit.ts#AutoMovieArchetypeDrumKit.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeDrumKit.part` delegates to `src/internal/templates/drum-kit/declareDrumKitPart.ts#declareDrumKitPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Shell, cymbal and pedal proportions use symbolic `AutoMovieArchetypeMeasure` expressions, and default-vs-authored mass selection leaves mass evaluation to `@automovie/compiler` and `@automovie/physics` with no local solving or simulation. `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates pedal, beater and hi-hat controls; Motions retains animation timing and paths.

- satisfied: true
