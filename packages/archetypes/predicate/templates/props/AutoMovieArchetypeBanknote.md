# src/templates/props/AutoMovieArchetypeBanknote.ts#AutoMovieArchetypeBanknote.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeBanknote.part` delegates directly to `declareBanknotePart` in `src/internal/templates/banknote/table-prop-parts/declareBanknotePart.ts`. All private helpers live exclusively under `src/internal/templates/banknote/`, composing `@automovie/interface` and public `AutoMovieArchetypePart` and `AutoMovieArchetypeSketch`.

`declareBanknotePart` passes `params` (`length`, `width`, `thickness`, `sheet`, `colors`, `kg`) against `BANKNOTE` through `ownSizes`, keeping the reference mass only when no dimension changes. It emits one `note` box piece using paper density (`MATERIAL_DENSITIES.paper`), authored or default `BANKNOTE_COLORS.note`, roughness `0.85`, symbolic `MEASURE` half-extents for placement and mounting, and optional `{ type: "sheet", along: "x", ...params.sheet }` yield when `params.sheet` is supplied. It exposes port `top` at `[0, thickness, 0]` and tabletop stacking sites via `stackSites` and `bodyGrip` (`grip`, `base`, `top`) with paper material.

The Model Compiler and geometry/physics engines evaluate box geometry, sheet drape, mass allocation, and site frames; no local math solving, tolerances, repairs, or stores occur. The optional `sheet` yield is emitted only when provided.

- satisfied: true
