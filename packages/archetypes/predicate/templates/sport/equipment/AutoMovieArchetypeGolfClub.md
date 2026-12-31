# src/templates/sport/equipment/AutoMovieArchetypeGolfClub.ts#AutoMovieArchetypeGolfClub.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-equipment/declareGolfClubPart.ts#declareGolfClubPart`. The helper imports only `@automovie/interface`, public primitives (`AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeTurned`, `AutoMovieArchetypeUnits`), and its own internal helpers (`SPORT_DRAWINGS.ts#SPORT_DRAWINGS`, `golfHeadForm.ts#golfHeadForm`, `SPORT_FRAMES.ts#SPORT_FRAMES`). It composes the lofted/lie-angled extruded `head` sub-assembly (measured mass `headKg`, drawn `golfHeadForm` finish, `head` and `face` sites), the `hosel` (`golfClubHosel` finish), `shaft`, and `grip` (`golfClubGrip` finish) positioned with symbolic `cos`/`sin` expressions, plus `grip`, `primaryGrip` and `supportGrip` sites. Authored kind, back style, handedness, dimensions, colours, `headKg` and `massKg` pass unchanged as symbolic expressions with no local evaluation, tolerances, random draws, fallback repairs or stores. The compiler and geometry/physics owners evaluate extrusion, finish, turned shafts, mass split, handed placement and contact sites.

- satisfied: true
