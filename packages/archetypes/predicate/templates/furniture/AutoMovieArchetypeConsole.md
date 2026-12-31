# src/templates/furniture/AutoMovieArchetypeConsole.ts#AutoMovieArchetypeConsole.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates to `src/internal/templates/console/declareConsolePart.ts#declareConsolePart`, which only passes authored dimensions and symbolic measures through `assemble`, `block`, `edge`, `pad` and `share` in the corresponding local helper files to the public `AutoMovieArchetypePart` and `AutoMovieArchetypeContact` primitives. The published widths are literal catalogue entries; all placement, solid bounds, mass and fitting findings belong to `@automovie/compiler` and `@automovie/geometry`. No pressure, clearance, rounding or repair is evaluated in the template. The cases `src/templates/furniture/AutoMovieArchetypeConsole.test.ts#console builds a work surface before a hollow bay at each listed width` and `#console accepts its author width and mass` are written but not executed in this review.

- satisfied: false
