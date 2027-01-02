# src/templates/music/AutoMovieArchetypeDeskBoomMic.ts#AutoMovieArchetypeDeskBoomMic.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeDeskBoomMic.part` delegates to `src/internal/templates/desk-boom-mic/declareDeskBoomMicPart.ts#declareDeskBoomMicPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Boom arm, spring and cord placements use symbolic `AutoMovieArchetypeMeasure` expressions, and default-vs-authored mass selection leaves mass evaluation to `@automovie/compiler` and `@automovie/physics` with no local solving or simulation. `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates boom hinge controls and ranges; Motions retains animation timing and paths.

- satisfied: true
