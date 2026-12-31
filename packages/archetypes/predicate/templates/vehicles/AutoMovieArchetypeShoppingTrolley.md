# src/templates/vehicles/AutoMovieArchetypeShoppingTrolley.ts#AutoMovieArchetypeShoppingTrolley.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeShoppingTrolley.part` delegates to `src/internal/templates/transport/part-templates/land/declareShoppingTrolleyPart.ts#declareShoppingTrolleyPart`, rewritten directly onto public primitives `AutoMovieArchetypePart`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeMatter` and `AutoMovieArchetypeBandRoll` with no legacy wrappers, zero runtime cycles, and zero imports from `models/` or `internal/part-templates/`. Uses `uses.drawn` (`{ draw, bindings }`) for symbolic draw binding compatibility; exposes basket panels, drawn wire `rodRow` meshes, four castors (swivel/fixed rear choice), four rolling bands, `grip`/`leftGrip`/`rightGrip`/`load` sites, `mirrorSides` symmetry and `totalKg`. All geometry, mass, band, constraint and findings evaluation belongs to the compiler and engines.

- satisfied: true
