# src/templates/sport/AutoMovieArchetypeBowlingLane.ts#AutoMovieArchetypeBowlingLane.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeBowlingLane.part` delegates once to `src/internal/templates/bowling-lane/declareBowlingLanePart.ts#declareBowlingLanePart`. The public file imports only `@automovie/interface` and its own helper. The helper composes `AutoMovieArchetypePart`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure` and `AutoMovieArchetypeFinish` declarations for floor boxes, spot inlays, named lane/gutter/approach/pin sites and one `mirrorSides` symmetry. Derived length, gutter and pin-row positions are symbolic expressions using public measure operations (`cos(30)`, `sum`, `difference`, `product`); no geometry, mass, placement or clearance is evaluated locally, and authored values, colors and faulty inputs pass unchanged to the compiler and Geometry.

- satisfied: true
