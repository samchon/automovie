# src/templates/gym/AutoMovieArchetypeSuspensionTrainer.ts#AutoMovieArchetypeSuspensionTrainer.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym-apparatus/gym-parts/declareSuspensionTrainerPart.ts#declareSuspensionTrainerPart`, composing only `@automovie/interface`, public primitives and helpers in the owned `src/internal/templates/gym-apparatus/` directory. It names the straps, anchors, handles, mass, colors and authored measures and passes them into `declareStandingBodies` and `AutoMovieArchetypeLocalFrame`/`AutoMovieArchetypeContact` declarations without deriving geometry or solving placements. The Compiler and Geometry owners evaluate the emitted assembly, shape, mass and joint declarations and report faults.

- satisfied: true
