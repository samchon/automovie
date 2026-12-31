# src/templates/sport/equipment/AutoMovieArchetypeLacrosseCrosse.ts#AutoMovieArchetypeLacrosseCrosse.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-equipment/declareLacrosseCrossePart.ts#declareLacrosseCrossePart`. The helper imports only `@automovie/interface`, public primitives (`AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeTurned`), and its own internal helpers (`SPORT_DRAWINGS.ts#SPORT_DRAWINGS`, `SPORT_FRAMES.ts#SPORT_FRAMES`). It declares the ribbed turned `shaft` (`lacrosseShaft` finish), closed oval `rim` path, `pocket`, `scoop`, `grip` and `blade` sites, and the counted `lace` group (`least: 0` without mesh, `least: 3` with yielding fabric `mesh` sheet loft) publishing `lace{lace}` tie sites and either `mesh{lace}` struts or a yielding `bag` loft attached per lace. Authored `laces` count, optional yielding `mesh`, dimensions, colours and mass pass unchanged without rounding, clamping, throwing, local random draws, tolerances or stores. The compiler and geometry/physics owners evaluate path, turned, strut and loft shapes, sheet yield, mass allocation, contact sites and invalid-count findings.

- satisfied: true
