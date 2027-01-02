# src/templates/garments/AutoMovieArchetypeDress.ts#AutoMovieArchetypeDress.draft

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`draft` delegates to `src/internal/templates/garment-compositions/AutoMovieArchetypeDress/garment-dress/declareDress.ts#declareDress`. It calls `AutoMovieArchetypeShirt.block` with an attached waist and `AutoMovieArchetypeSkirt.block` with quarter widths from the bodice and the stated gather. The garment primitives join corresponding waist arcs and carry the authored allowances, fabric, density, spacing and dart measures into the draft. Geometry and Physics evaluate cut, fit and drape.

- satisfied: true
