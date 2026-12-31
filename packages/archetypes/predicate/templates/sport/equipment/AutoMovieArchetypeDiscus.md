# src/templates/sport/equipment/AutoMovieArchetypeDiscus.ts#AutoMovieArchetypeDiscus.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-equipment/declareDiscusPart.ts#declareDiscusPart`. The helper imports only `@automovie/interface`, public primitives (`AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMatter`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeTurned`), and its own internal helper (`discusBodyForm.ts#discusBodyForm`). It declares a turned disc body (allocated mass, default inlaid-plate/undercut `AutoMovieArchetypeSketch.revolve` drawing), an octagonal steel `ring` rim (`touch: "face"`, `AutoMovieArchetypeMatter.weighed("steel").weight`), and `grip` (`round`) and `edge` (`span`) sites. Authored kind defaults, dimensions, material, colours, mass and custom drawing pass unchanged as symbolic expressions with no local numerical solving, tolerances, random draws, fallback repairs or stores. The compiler and geometry/physics owners evaluate turned/ring geometry, revolve drawings, density/allocation mass, placement and contact sites.

- satisfied: true
