# src/templates/vehicles/AutoMovieArchetypeDoubleScull.ts#AutoMovieArchetypeDoubleScull.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Restored in pure two-layer code (`src/internal/templates/doubleScull/declareDoubleScullPart.ts` and `src/templates/vehicles/AutoMovieArchetypeDoubleScull.ts`) with full parity to `src/models/vehicles/water/AutoMovieArchetypeDoubleScull.ts`, `src/internal/part-templates/water/declareDoubleScullPart.ts` and `declareScullShellPart.ts`: full 38 `Dimension` values, Filippi F13 / Empacher `BANDS`, `BUILD`, `COLORS`, `REFERENCE` and `UNITS`, lofted closed hull wall with outer/inner stations, lofted `aftDeck`/`foreDeck`, skeg fin, bow/stroke rails, boards, footbars, tilted footplates, sliding seats (`bowSlide`/`strokeSlide`), rigger stays, articulated 3-joint sculls (`*Sweep`/`*Dip`/`*Feather`) with lock horns/keeper, loom, handle, blade, `*Grip`/`*Tip` sites, `scullRest` inclination law bound via `uses.drawn`, and `mirrorSides` symmetry gated on zero `workStep` and `handleStep`. Note: `uses.drawn` is retained because `IAutoMoviePartAssembly` has no assembly-level `bindings` field. No `models/` or `internal/part-templates/` imports, no legacy wrappers, and no type assertions.

- satisfied: true
