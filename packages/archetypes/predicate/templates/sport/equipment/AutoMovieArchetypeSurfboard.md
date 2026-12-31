# src/templates/sport/equipment/AutoMovieArchetypeSurfboard.ts#AutoMovieArchetypeSurfboard.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-equipment/declareSurfboardPart.ts#declareSurfboardPart`. The helper imports only `@automovie/interface`, public primitives (`AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeUnits`), and its own internal helpers (`SPORT_DRAWINGS.ts#SPORT_DRAWINGS`, `SPORT_FRAMES.ts#SPORT_FRAMES`). It declares three chamfered-rail lofted sections (`board` with `sheetY` finish, `nose`, `tail`), optional ray-projected swept `fin` extrusions (`projectRay("enter", [0, 1, 0])`, `surfboardFin` finish, measured `finMass`), `top`, `rail`, `leftRail`, `rightRail` and conditional rider sites (`prone`, `leftPush`/`rightPush`, `frontStance`/`rearStance`), and `sides` mirror symmetry via `AutoMovieArchetypeLocalFrame.mirrorSides`. Authored model, fin mode, dimensions, colours and mass pass unchanged as symbolic expressions with no local evaluation, tolerances, random draws, fallback repairs or stores. The compiler and geometry/physics owners evaluate lofts, extrusions, ray projections, finishes, mass allocation, symmetries and contact sites.

- satisfied: true
