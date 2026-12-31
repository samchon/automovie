# src/templates/vehicles/AutoMovieArchetypeServiceJack.ts#AutoMovieArchetypeServiceJack.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeServiceJack.part` delegates to `src/internal/templates/transport/part-templates/wheel-service/declareServiceJackPart.ts#declareServiceJackPart`, rewritten directly onto public primitives `AutoMovieArchetypePart`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeCoupling` and `AutoMovieArchetypeMatter` with no legacy wrappers, zero runtime cycles (`WHEEL_SERVICE_SIZE` imported directly), and zero imports from `models/` or `internal/part-templates/`. Exposes `lift` follower slide, `turn` hinge, `follow` coupling (`jackRise / 360`), repeated guide wall copies, `mount`/`grip` sites and `totalKg`. All geometry, coupling, mass and findings belong to the compiler and engines.

- satisfied: true
