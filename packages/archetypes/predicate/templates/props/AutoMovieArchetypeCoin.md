# src/templates/props/AutoMovieArchetypeCoin.ts#AutoMovieArchetypeCoin.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeCoin.part` delegates directly to `declareCoinPart` in `src/internal/templates/coin/table-prop-parts/declareCoinPart.ts` with `params`, `REFERENCE`, and `params.build ?? COIN_BUILD`. All private helpers live exclusively under `src/internal/templates/coin/`, composing `@automovie/interface` and public `AutoMovieArchetypePart` and `AutoMovieArchetypeSketch`.

`declareCoinPart` resolves `diameter`, `thickness`, and `kg` via `ownSizes` (invalidating `reference.mass` when `params.build` or a size changes) and merges `COIN_COLORS`. Using symbolic `MEASURE`, `difference`, and `scaled` expressions, it builds two turned pieces (`rim` with bore and chamfered lip stations, and inner `face` disc) dressed with `COIN_DRESS` and brass density (`MATERIAL_DENSITIES.brass`). It publishes port `top` at `[0, thickness, 0]` and sites `edge` (`bodyGrip`), `faceObverse`, and `faceReverse`.

Geometry, high-detail finishes, mass allocation, and port/site frames are evaluated by the Model Compiler and geometry/physics engines; no local calculation, tolerance, hidden repair, or store exists here.

- satisfied: true
