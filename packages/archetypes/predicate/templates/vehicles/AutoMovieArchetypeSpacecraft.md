# src/templates/vehicles/AutoMovieArchetypeSpacecraft.ts#AutoMovieArchetypeSpacecraft.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeSpacecraft.part` delegates to `src/internal/templates/transport/part-templates/air/declareSpacecraftPart.ts#declareSpacecraftPart`, rewritten directly onto public primitives `AutoMovieArchetypePart`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeContact` and `AutoMovieArchetypeMatter` with no legacy wrappers, zero runtime cycles (`SPACECRAFT_BANDS`/`SPACECRAFT_BUILD` imported directly), and zero imports from `models/` or `internal/part-templates/`. Exposes `choices.sizes` (`published` vs `specimen` with required positive limits), cabin hatch constraints, and retains `uses.drawn` (`{ draw, bindings }`). Exposes cabin shell, nose cheeks, optional walkway and engines, handrails, seat/console, boarding hatch, attitude pitch/roll stick, thrust lever and all sites/controls. All geometry, mass, laws and findings belong to the compiler and engines.

- satisfied: true
