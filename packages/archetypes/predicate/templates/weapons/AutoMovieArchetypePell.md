# src/templates/weapons/AutoMovieArchetypePell.ts#AutoMovieArchetypePell.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/weapons/declarePellPart.ts#declarePellPart`, declaring the vertical `post` tube and, when `footing !== "ground"`, four radially oriented feet (`footA..footD`, placed solely by `frame` with `z === 0 ? 90 : 0` rotation) and matching vertical braces (`braceA..braceD`) via `src/internal/templates/weapons/buildAssembly.ts#buildAssembly`. Authored `footing`, `height`, `diameter`, `braceHeight`, `kg` and `colors.wood` pass unchanged through `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeLocalFrame` and `AutoMovieArchetypeContact.point` (`target`, `top`). No legacy model or peer private helper is imported; geometry, mass allocation and findings stay with the compiler and its geometry and physics owners.

- satisfied: true
