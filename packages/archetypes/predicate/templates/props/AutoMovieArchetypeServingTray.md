# src/templates/props/AutoMovieArchetypeServingTray.ts#AutoMovieArchetypeServingTray.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` forwards authored model (including `"specimen"`), dimensions, material, mass and colour to `src/internal/templates/servingtray/declareServingTrayPart.ts#declareServingTrayPart`. For `"specimen"`, `figures` is empty, `defaultMaterial` falls back to `"wood"`, density follows the authored material when listed, and shell-volume mass is used unless `kg` is stated. The helper composes one public `AutoMovieArchetypeBlock.part` tray leaf with a symbolic `AutoMovieArchetypeMeasure` shell-volume mass expression or measured reference mass, and attaches the six named contact sites through bound `IBind` surface types. Its public frame rig and `fixed` join stand the block at the origin, with explicit port and site references. No shape, placement, mass or clearance is solved locally; model figures, densities and defaults are plain copied data with no legacy model or private helper import. The compiler and engine evaluate the emitted declaration.

- satisfied: true
