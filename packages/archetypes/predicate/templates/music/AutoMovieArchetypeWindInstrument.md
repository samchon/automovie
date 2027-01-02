# src/templates/music/AutoMovieArchetypeWindInstrument.ts#AutoMovieArchetypeWindInstrument.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeWindInstrument.part` delegates to `src/internal/templates/wind-instrument/declareWindInstrumentPart.ts#declareWindInstrumentPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Key positions, bell flare factors and bore coordinates use symbolic `AutoMovieArchetypeMeasure` expressions, foreign-key validation is forwarded via `draw` to `@automovie/compiler`, and default-vs-authored mass selection leaves mass evaluation to `@automovie/compiler` and `@automovie/physics` with no local solving or simulation. `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared key and valve controls; Motions retains animation timing and paths.

- satisfied: true
