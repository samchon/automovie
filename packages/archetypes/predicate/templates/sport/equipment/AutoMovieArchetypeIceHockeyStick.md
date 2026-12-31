# src/templates/sport/equipment/AutoMovieArchetypeIceHockeyStick.ts#AutoMovieArchetypeIceHockeyStick.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-equipment/declareIceHockeyStickPart.ts#declareIceHockeyStickPart`. The helper imports only `@automovie/interface`, public primitives (`AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`), and its own internal helper (`SPORT_DRAWINGS.ts#SPORT_DRAWINGS`). It declares the curved `blade` bar, the leaning rectangular `shaft` (`iceHockeyShaft` finish) tilted by `lie` using symbolic `cos`/`sin` expressions, the eight-vertex `convex` moulded `heel`, and the `grip` and `blade` pad sites. Authored handedness, dimensions, colours and mass pass unchanged as symbolic expressions with no local evaluation, tolerances, random draws, fallback repairs or stores. The compiler and geometry/physics owners evaluate bar, box and convex shapes, finish, handed placement, mass allocation and contact sites.

- satisfied: true
