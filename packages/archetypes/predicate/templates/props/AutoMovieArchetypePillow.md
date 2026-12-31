# src/templates/props/AutoMovieArchetypePillow.ts#AutoMovieArchetypePillow.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` forwards authored kind, dimensions, mass, colour, squeeze and build selection to `src/internal/templates/pillow/declarePillowPart.ts#declarePillowPart`. The helper composes one public `AutoMovieArchetypeBlock.part` fabric leaf, passes symbolic expressions through `AutoMovieArchetypeMeasure` for faces and corner pinch sites, and emits `AutoMovieArchetypeMatter.measured` with the authored or reference mass (or a symbolic density-times-volume expression for authored sizes). Authored `squeeze` yield passes unchanged. The public rig and `fixed` join stand the leaf on the origin and expose the four named sites. No geometry, mass or contact placement is evaluated locally; defaults are plain copied data with no legacy private import. The compiler and engine evaluate the emitted declaration. `src/templates/props/AutoMovieArchetypePillow.test.ts` covers references, sites and authored dimensions. Execution and independent review remain unverified.

- satisfied: true
