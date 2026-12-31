# src/templates/vehicles/AutoMovieArchetypeMotorcycle.ts#AutoMovieArchetypeMotorcycle.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Restored in pure two-layer code (`src/internal/templates/motorcycle/declareMotorcyclePart.ts` and `src/templates/vehicles/AutoMovieArchetypeMotorcycle.ts`) with full parity to `src/models/vehicles/land/AutoMovieArchetypeMotorcycle.ts`, `src/internal/part-templates/land/declareMotorcyclePart.ts` and `MOTORCYCLE_{BUILD,COLORS,MODELS,REFERENCE,UNITS}`: `cb500Hornet`, `mt07` and `pcx125` model presets (plus `"specimen"`), `pegs` vs `board` foot layout with floorboard/shield, steering axis hinge (`steering`) carrying fork/yoke/stem/riser/handlebar/grips/front wheel, spoked wheels with radial circle-course spokes, rolling bands and mark ports, front/rear headlamp/tail/indicator solids, `mirrorSides` symmetry, `counts.spokes`, `totalKg`, and `scooterShield` incline law via `uses.drawn` when `feet === "board"`. Note: lamp channels/spot light outputs from the model-level `vehicleLamps` are not exposed on the static part API (matching the legacy `part()` JSDoc "Its lamps are solids that give no light"), and `uses.drawn` is retained because `IAutoMoviePartAssembly` has no assembly-level `bindings` field. No `models/` or `internal/part-templates/` imports, no legacy wrappers, and no type assertions.

- satisfied: true
