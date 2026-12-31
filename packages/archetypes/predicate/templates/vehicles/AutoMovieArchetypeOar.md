# src/templates/vehicles/AutoMovieArchetypeOar.ts#AutoMovieArchetypeOar.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeOar.part` delegates once (no parameter initializer) to `src/internal/templates/oar/declareOarPart.ts#declareOarPart`, composing `@automovie/interface` types with public `AutoMovieArchetypePosed` (from `templates/mechanisms/`) and public shape/physics primitives. It restores `oarRest`, `material`, `saddle`, `lockClosed`, and the correct `sweep` (lock hardware) -> `dip` (loom, handle, grip) -> `feather` (blade, tip) hierarchy with zero imports from `models/` or `internal/part-templates/`. All geometry, joint evaluation, mass and findings belong to the compiler and engines.

- satisfied: true
