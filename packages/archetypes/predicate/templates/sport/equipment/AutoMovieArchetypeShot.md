# src/templates/sport/equipment/AutoMovieArchetypeShot.ts#AutoMovieArchetypeShot.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-equipment/declareShotPart.ts#declareShotPart`. The helper imports only `@automovie/interface`, public primitives (`AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMatter`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeTurned`), and its own internal helper (`SPORT_DRAWINGS.ts#SPORT_DRAWINGS`). It declares a single measured-mass sphere resting on its bottom port with default fill-plug `shot` finish, plus `grip` and `top` sites. Authored kind defaults, diameter, mass, material, colour and custom drawing pass unchanged as symbolic expressions with no local evaluation, tolerances, random draws, fallback repairs or stores. The compiler and geometry/physics owners evaluate sphere geometry, finish rendering, measured mass, placement and contact sites.

- satisfied: true
