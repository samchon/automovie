# src/templates/sport/AutoMovieArchetypeBowlingLane.ts#AutoMovieArchetypeBowlingLane.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/bowling-lane/declareBowlingLanePart.ts#declareBowlingLanePart`. The public file imports only `@automovie/interface` and its own helper. The helper composes `AutoMovieArchetypePart`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure` and `AutoMovieArchetypeFinish` declarations for floor boxes, transparent spot colliders, pattern sites, ten pin leaves and a mirror symmetry. Derived length, gutter and pin-row positions are symbolic expressions using public measure operations; no geometry, mass, placement or clearance is evaluated locally, and authored values, density-free shares, colors and faulty inputs pass unchanged. Written cases `src/templates/sport/AutoMovieArchetypeBowlingLane.test.ts#declares a ten-pin lane with approach, gutters and pin spots`, `#sets all ten pin spots on equilateral rows and honors colors` and `#keeps physical dimensions, sites and ports in high detail while changing drawings` remain unexecuted here.

- satisfied: true
