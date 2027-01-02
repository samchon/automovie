# src/templates/music/AutoMovieArchetypeInstrumentAccessory.ts#AutoMovieArchetypeInstrumentAccessory.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeInstrumentAccessory.part` delegates to `src/internal/templates/instrument-accessory/declareInstrumentAccessoryPart.ts#declareInstrumentAccessoryPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. Strap and plectrum dimensions use symbolic `AutoMovieArchetypeMeasure` expressions, and default-vs-authored mass selection leaves mass evaluation to `@automovie/compiler` and `@automovie/physics` with no local solving or simulation. `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared joints if any; Motions retains animation timing and paths.

- satisfied: true
