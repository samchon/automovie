# src/templates/sport/equipment/AutoMovieArchetypeFieldHockeyStick.ts#AutoMovieArchetypeFieldHockeyStick.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-equipment/declareFieldHockeyStickPart.ts#declareFieldHockeyStickPart`. The helper imports only `@automovie/interface`, public primitives (`AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeTurned`), and its own internal helpers (`SPORT_DRAWINGS.ts#SPORT_DRAWINGS`, `SPORT_FRAMES.ts#SPORT_FRAMES`). It declares the two quarter-turn curved `tube` J-head arcs (`head` and `toe`), the six-point flat-front rounded-back lofted `heel` and `shaft`, the wound `handle` (`fieldHockeyHandle` finish), and the `grip` and `blade` pad sites. Authored dimensions, colours and mass pass unchanged as symbolic expressions with no local evaluation, tolerances, random draws, fallback repairs or stores. The compiler and geometry/physics owners evaluate tube arcs, loft geometry, finish, mass allocation, placement and contact sites.

- satisfied: true
