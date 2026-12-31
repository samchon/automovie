# src/templates/vehicles/AutoMovieArchetypeWheelbarrow.ts#AutoMovieArchetypeWheelbarrow.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeWheelbarrow.part` delegates to `src/internal/templates/transport/part-templates/land/declareWheelbarrowPart.ts#declareWheelbarrowPart`, rewritten directly onto public primitives `AutoMovieArchetypePart`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeMatter` and `AutoMovieArchetypeBandRoll` with no legacy wrappers, zero runtime cycles, and zero imports from `models/` or `internal/part-templates/`. Uses `uses.drawn` (`{ draw, bindings }`) for symbolic draw binding compatibility; exposes lofted tray walls, tray, axle, struts, grips, wheel hinge, `wheelSpinRoad` band, `leftGrip`/`rightGrip`/`load` sites, `mirrorSides` symmetry and `totalKg`. All geometry, mass, band, constraint and findings evaluation belongs to the compiler and engines.

- satisfied: true
