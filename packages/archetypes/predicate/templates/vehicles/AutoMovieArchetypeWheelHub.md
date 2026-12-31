# src/templates/vehicles/AutoMovieArchetypeWheelHub.ts#AutoMovieArchetypeWheelHub.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeWheelHub.part` delegates to `src/internal/templates/transport/part-templates/wheel-service/declareServiceHubPart.ts#declareServiceHubPart`, rewritten directly onto public primitives `AutoMovieArchetypePart`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeContact` and `AutoMovieArchetypeMatter` with no legacy wrappers, zero runtime cycles, and zero imports from `models/` or `internal/part-templates/`. Exposes `base`, `liftMount`, `mount` (with `boreFit`), `fastenerMount`, endless `spin` hinge control, carrier/flange/pilot geometry and `totalKg`. All geometry, fit, mass and findings belong to the compiler and engines.

- satisfied: true
