# src/templates/props/AutoMovieArchetypeDie.ts#AutoMovieArchetypeDie.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeDie.part` delegates directly to `declareDiePart` in `src/internal/templates/die/table-prop-parts/declareDiePart.ts` with `params` and `REFERENCE`. All private helpers live exclusively under `src/internal/templates/die/`, composing `@automovie/interface` and public `AutoMovieArchetypePart` and `AutoMovieArchetypeSketch`.

`declareDiePart` passes `side` (default `DIE.side`) and `kg` through `ownSizes` (keeping `reference.mass` only when `side` is unchanged), builds one rounded acrylic `cube` box (`slab` drawing via `AutoMovieArchetypeSketch.padded`, density `MATERIAL_DENSITIES.acrylic`), and emits drawn-only circular pip extrusions on all six faces via `DIE_FACES`, `printPiece`, and `circleOutline` using symbolic `MEASURE` offsets for `edge`, `pip`, and `pipSpacing`. It publishes port `top` at `[0, side, 0]` and tabletop stacking sites via `stackSites` and `bodyGrip`.

The Model Compiler and geometry/physics engines evaluate box/slab geometry, pip extrusions, mass allocation, and site frames; no local solving, tolerances, hidden repairs, or stores run in this template.

- satisfied: true
