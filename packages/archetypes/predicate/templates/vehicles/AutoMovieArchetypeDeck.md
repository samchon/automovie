# src/templates/vehicles/AutoMovieArchetypeDeck.ts#AutoMovieArchetypeDeck.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeDeck.part` delegates once (no parameter initializer) to `src/internal/templates/deck/declareDeckPart.ts#declareDeckPart`, composing only `@automovie/interface` types and public primitives `AutoMovieArchetypePart`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeMatter` and `AutoMovieArchetypeUnits`. It restores the Liberty-ship `REFERENCE`, `GUARD` defaults, ISO 5480 `RULES` (`required: true`), `guard: "iso5480" | "specimen"`, counted line courses for stanchions and lower rails, hollow steel toprail tubes, `top`/`leftRail`/`rightRail` sites, `mirrorSides` symmetry, `colors`, `drawings`, and `uses.drawn` limit checking. Zero imports from `models/` or `internal/part-templates/`. All geometry, mass, course expansion, limit checks and findings belong to the compiler and engines.

- satisfied: true
