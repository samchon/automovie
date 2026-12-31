# src/templates/sport/equipment/AutoMovieArchetypeCricketBat.ts#AutoMovieArchetypeCricketBat.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-equipment/declareCricketBatPart.ts#declareCricketBatPart`. The helper imports only `@automovie/interface`, public primitives (`AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeTurned`), and its own internal helpers (`SPORT_DRAWINGS.ts#SPORT_DRAWINGS`, `SPORT_FRAMES.ts#SPORT_FRAMES`). It declares the eight-point cambered, bowed and spine-swelled lofted `blade`, the round turned `handle` (`cricketBatHandle` ringed finish), and the bowed `blade` pad and `grip` sites. Authored dimensions, colours and mass pass unchanged as symbolic expressions with no local evaluation, tolerances, random draws, fallback repairs or stores. The compiler and geometry/physics owners evaluate loft geometry, turned finish, mass allocation, placement and contact sites.

- satisfied: true
