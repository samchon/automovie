# src/templates/music/AutoMovieArchetypeGuitar.ts#AutoMovieArchetypeGuitar.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeGuitar.part` delegates to `src/internal/templates/guitar/declareGuitarPart.ts#declareGuitarPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. String gauges, fret/nut stations and inch conversions use symbolic `AutoMovieArchetypeMeasure` and `AutoMovieArchetypeUnits` expressions, and default-vs-authored mass selection leaves mass evaluation to `@automovie/compiler` and `@automovie/physics` with no local solving or simulation. `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared controls; Motions retains animation timing and paths.

- satisfied: true
