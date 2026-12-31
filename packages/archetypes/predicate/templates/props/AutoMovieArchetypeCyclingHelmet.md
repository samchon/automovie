# src/templates/props/AutoMovieArchetypeCyclingHelmet.ts#AutoMovieArchetypeCyclingHelmet.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeCyclingHelmet.part` delegates directly to `declareCyclingHelmetPart` in `src/internal/templates/cycling-helmet/wearable-geometry/declareCyclingHelmetPart.ts` with `params` and `REFERENCE`. All private helpers live exclusively under `src/internal/templates/cycling-helmet/`, composing `@automovie/interface` and public `AutoMovieArchetypePart` and `AutoMovieArchetypeSketch`.

`declareCyclingHelmetPart` passes `reference` and `params` through `ownSizes` (dropping `reference.mass` when sizes or `browHeight`, `domeHeight`, `browShare`, `domeShare`, or `topShare` change) and merges `CYCLING_HELMET_COLORS`. Using symbolic `MEASURE` expressions, it emits two loft pieces (`shell` crown cap and closed hollow `shell-wall`) dressed with `FITTING_DETAILS.cyclingHelmet` via `dressPieces`, exposing `wear` at the inner crown and exit-ray projected `grip` and `supportGrip` sites linked by `sidesAlike` symmetry.

The Model Compiler and geometry/physics engines evaluate loft surfaces, exit-ray site projections, symmetry, mass allocation, and high-detail dressing; no local solving, tolerances, hidden repairs, or stores occur.

- satisfied: true
