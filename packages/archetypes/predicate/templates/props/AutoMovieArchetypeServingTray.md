# src/templates/props/AutoMovieArchetypeServingTray.ts#AutoMovieArchetypeServingTray.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` forwards authored model, dimensions, material, mass and colour to `src/internal/templates/servingtray/declareServingTrayPart.ts#declareServingTrayPart`. The helper composes one public `AutoMovieArchetypeBlock.part` tray leaf with a symbolic `AutoMovieArchetypeMeasure` shell-volume mass expression or measured reference mass, and attaches the six named contact sites through bound `IBind` surface types. Its public frame rig and `fixed` join stand the block at the origin, with explicit port and site references. No shape, placement, mass or clearance is solved locally; model figures, densities and defaults are plain copied data with no legacy model or private helper import. The compiler and engine evaluate the emitted declaration. `src/templates/props/AutoMovieArchetypeServingTray.test.ts` covers the three reference trays, six sites and authored shell mass. Tests and independent review remain unverified.

- satisfied: true
