# src/templates/nature/AutoMovieArchetypeFireRing.ts#AutoMovieArchetypeFireRing.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/fireRing/declareFireRingPart.ts#declareFireRingPart`. The public file imports only `@automovie/interface` and its own helper; the helper imports only interface types and public `AutoMovieArchetypeContact`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure` and `AutoMovieArchetypePart`. It maps authored kind, plate count, wall and sizes into one tube leaf with optional segmented arc, exposes base and edge ports, declares edge and fire contacts through `Contact`, and allocates the authored mass. Outer and inner radii, arc angles and edge position are symbolic `Measure` expressions; `draw.limits` checks positive `diameter`, `height`, `wall` and `mass`, and `draw.constraints` enforces `0.5 * diameter - wall > 0` (`"The wall leaves room for the fire."`). Geometry builds the tube, bore polygon and sites while the compiler resolves values and reports invalid dimensions.

- satisfied: true
