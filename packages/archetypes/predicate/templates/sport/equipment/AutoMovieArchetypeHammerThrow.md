# src/templates/sport/equipment/AutoMovieArchetypeHammerThrow.ts#AutoMovieArchetypeHammerThrow.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-equipment/declareHammerThrowPart.ts#declareHammerThrowPart`. The helper imports only `@automovie/interface`, public primitives (`AutoMovieArchetypeBar`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMatter`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeTurned`), and its own internal helpers (`SPORT_DRAWINGS.ts#SPORT_DRAWINGS`, `SPORT_FRAMES.ts#SPORT_FRAMES`). It declares the allocated head sphere (`hammerThrowHead` finish), steel-density wire and side braces (`AutoMovieArchetypeMatter.weighed("steel").weight`), steel handle (`hammerThrowHandle` finish), and `grip` (placed at handle height `topY`), `head` and `tip` sites. Authored kind defaults, dimensions, material, colours, mass and custom drawing pass unchanged as symbolic expressions with no local evaluation, tolerances, random draws, fallback repairs or stores. The compiler and geometry/physics owners evaluate solid shapes, finishes, placement, mass allocation and contact sites.

- satisfied: true
