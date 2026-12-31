# src/templates/sport/equipment/AutoMovieArchetypeCue.ts#AutoMovieArchetypeCue.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-equipment/declareCuePart.ts#declareCuePart`. The helper imports only `@automovie/interface`, public primitives (`AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMatter`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeTurned`, `AutoMovieArchetypeUnits`), and its own internal helpers (`SPORT_DRAWINGS.ts#SPORT_DRAWINGS`, `SPORT_FRAMES.ts#SPORT_FRAMES`). It declares the active butt and/or shaft pieces (`whole`, `butt`, `shaft`): tapered `butt`, `buttCollar` (`cueCollar` finish), `pin` (`cuePin` finish), hollow `shaftCollar` (`cueCollar` finish), pro-taper `shaft`, `ferrule`, and `tip` (`cueTip` finish) using `AutoMovieArchetypeMatter.weighed` densities or allocation under `totalKg`, plus `buttGrip`, `shaftGrip` and `tip` sites. Authored piece selection, butt/shaft presets, dimensions, colours and mass pass unchanged as symbolic expressions with no local evaluation, tolerances, random draws, fallback repairs or stores. The compiler and geometry/physics owners evaluate turned shapes, finishes, density/allocation mass, placement and contact sites.

- satisfied: true
