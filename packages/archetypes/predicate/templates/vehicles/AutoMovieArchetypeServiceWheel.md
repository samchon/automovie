# src/templates/vehicles/AutoMovieArchetypeServiceWheel.ts#AutoMovieArchetypeServiceWheel.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeServiceWheel.part` delegates to `src/internal/templates/transport/part-templates/wheel-service/declareServiceWheelPart.ts#declareServiceWheelPart`, rewritten directly onto public primitives `AutoMovieArchetypePart`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeContact` and `AutoMovieArchetypeMatter` with no legacy wrappers, zero runtime cycles, and zero imports from `models/` or `internal/part-templates/`. Exposes `base`, `mount` (with `boreFit`), `fastenerSeat`, `leftGrip`/`rightGrip`, `mirrorSides` symmetry, contoured ring profiles for tyre/rim/seat and `totalKg`. All geometry, fit, mass and findings belong to the compiler and engines.

- satisfied: true
