# src/templates/props/AutoMovieArchetypeFoodPortion.ts#AutoMovieArchetypeFoodPortion.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` passes authored kind, dimensions, mass, colour and squeeze inputs unchanged to `src/internal/templates/foodportion/declareFoodPortionPart.ts#declareFoodPortionPart`. The helper composes one public `AutoMovieArchetypeBlock.part` with `AutoMovieArchetypeMatter.measured`, uses symbolic `AutoMovieArchetypeMeasure.product` expressions for half-height and the fallback water-mass expression, and adds local `top`, `pick` and `rest` contact sites. A public frame rig is joined with `AutoMovieArchetypePart.fixed` and both ports and sites are explicitly exported. No shape, placement, mass, squeeze or clearance is solved here; kind defaults, sizes and colours are copied plain reference data with no legacy model or private helper import. The compiler and engine evaluate the emitted declaration. `src/templates/props/AutoMovieArchetypeFoodPortion.test.ts` covers default kinds, authored dimensions and water mass, sites, and carried yield declarations. Tests and independent review remain unverified until executed by the shared watch and CI.

- satisfied: true
