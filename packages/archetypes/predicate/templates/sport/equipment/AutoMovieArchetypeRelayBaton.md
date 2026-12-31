# src/templates/sport/equipment/AutoMovieArchetypeRelayBaton.ts#AutoMovieArchetypeRelayBaton.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-equipment/declareRelayBatonPart.ts#declareRelayBatonPart`. The helper imports only `@automovie/interface`, public primitives (`AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMatter`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeTurned`), and its own internal helpers (`SPORT_DRAWINGS.ts#SPORT_DRAWINGS`, `SPORT_FRAMES.ts#SPORT_FRAMES`). It declares one hollow measured-mass turned tube with default rolled-end `relayBatonTube` ring finish and `grip`, `front`, `back`, `frontTip` and `backTip` sites. Authored length, diameter, wall, mass, material, colour and custom drawing pass unchanged as symbolic expressions with no local evaluation, tolerances, random draws, fallback repairs or stores. The compiler and geometry/physics owners evaluate tube geometry, finish, measured mass, placement and contact sites.

- satisfied: true
