# src/templates/sport/equipment/AutoMovieArchetypeBaseballBat.ts#AutoMovieArchetypeBaseballBat.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-equipment/declareBaseballBatPart.ts#declareBaseballBatPart`. The helper imports only `@automovie/interface`, public primitives (`AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeTurned`, `AutoMovieArchetypeUnits`), and its own internal helpers (`SPORT_DRAWINGS.ts#SPORT_DRAWINGS`, `batBarrelForm.ts#batBarrelForm`, `SPORT_FRAMES.ts#SPORT_FRAMES`). It declares the four wooden turned solids (`knob` with `baseballBatKnob` finish, `handle` with `baseballBatHandle` wound finish, `taper`, and `barrel` with cupped `AutoMovieArchetypeSketch.revolve` drawing), plus `grip`, `primaryGrip`, `supportGrip` and `face` sites. Authored model choices, dimensions, colours and mass pass unchanged as symbolic expressions with no local evaluation, tolerances, random draws, fallback repairs or stores. The compiler and geometry/physics owners evaluate turned sections, revolve drawing, mass allocation, placement and contact sites.

- satisfied: true
