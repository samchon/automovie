# src/templates/music/AutoMovieArchetypeDjDeck.ts#AutoMovieArchetypeDjDeck.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeDjDeck.part` delegates to `src/internal/templates/dj-deck/declareDjDeckPart.ts#declareDjDeckPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Foot, platter and fader coordinates use symbolic `AutoMovieArchetypeMeasure` expressions, and default-vs-authored mass selection leaves mass evaluation to `@automovie/compiler` and `@automovie/physics` with no local solving or simulation. `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates platter, fader and knob controls; Motions retains animation timing and paths.

- satisfied: true
