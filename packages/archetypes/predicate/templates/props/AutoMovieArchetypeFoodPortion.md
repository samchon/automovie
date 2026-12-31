# src/templates/props/AutoMovieArchetypeFoodPortion.ts#AutoMovieArchetypeFoodPortion.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` passes authored kind, dimensions, mass, colour and squeeze inputs unchanged to `src/internal/templates/foodPortion/declareFoodPortionPart.ts#declareFoodPortionPart`. The helper composes one public `AutoMovieArchetypeBlock.part` with `AutoMovieArchetypeMatter.measured`, uses symbolic `AutoMovieArchetypeMeasure.product` expressions for half-height and the fallback water-mass expression, and adds local `top`, `pick` and `rest` contact sites. A public frame rig is joined with `AutoMovieArchetypePart.fixed`, both ports and sites are explicitly exported, and `AutoMovieArchetypeDraw.draw` declares positive `limits` on `width`, `height`, `depth` and `mass` (`"Expected a positive width."`). No shape, placement, mass, squeeze or clearance is solved here; kind defaults, sizes and colours are copied plain reference data with no legacy model or private helper import. The compiler and engine evaluate the emitted declaration.

- satisfied: true
