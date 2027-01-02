# src/templates/props/tool/AutoMovieArchetypeShavingRazor.ts#AutoMovieArchetypeShavingRazor.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates to `src/internal/templates/shavingRazor/declareShavingRazorPart.ts#declareShavingRazorPart`. The helper reads model measurements, colors, units and reference sizes directly. It uses the model mass for the stock razor. A custom build excludes that mass and an explicit `kg` takes precedence. The build fields do not set individual blade geometry. The declaration hinges the cartridge on the root, forwards `cartridge.face` and selects the supplied handle’s grip when present. It declares length, width and pivot limits for the compiler and Geometry to evaluate.

- satisfied: true
