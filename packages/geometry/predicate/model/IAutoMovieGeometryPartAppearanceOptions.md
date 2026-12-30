# src/model/IAutoMovieGeometryPartAppearanceOptions.ts#IAutoMovieGeometryPartAppearanceOptions.drawingOf

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[drawingOf](../../src/model/IAutoMovieGeometryPartAppearanceOptions.ts) supplies a rigid high-detail drawing in the local frame through [realizePartAppearance.ts](../../src/internal/part-model/realizePartAppearance.ts). [drawPartForm.ts](../../src/internal/part-model/drawPartForm.ts) supplies the default result. A finish needs its support and a truncation needs its hull, so neither goes through this callback.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Low detail and rejected deforming replacements require zero supplier calls. For N equal bevels one local result should serve all N, with zero physical shapes or mass aggregations.
- Shape construction: A successful mesh can replace the primary cell while redundant visual cells become clear. The support and collision solids remain available to their readers.
- Spatial queries: There is no proximity lookup in the supplier contract. Seam proof and boundary drawing run separately after occurrence replacement.
- Coupling: The drawing path is attached by [ModelIssues.ts](../../src/internal/model-runtime/ModelIssues.ts) on every use. A warning-bearing result must contribute its warning at each occurrence. A refused replacement leaves the base display in place.
- Numerical decisions: Compare ordered warnings, partial values and reflected triangle winding with separate direct calls. No exact sign selects a drawing supplier.
- Approximation: The callback introduces no fit of its own. Mesh chord and placement errors still require comparison with the local surface and final transformed support.

[AutoMovieGeometryModel.test.ts](../../src/model/AutoMovieGeometryModel.test.ts#L122) selects one high-detail bevel. [drawPartForm.test.ts](../../src/internal/part-model/drawPartForm.test.ts) describes sharing but a repeated partial result still needs a path-by-path control. The earlier public selection recorded four passes on an earlier working tree. No run covers this working tree.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The drawing map now keeps the complete relative result by form content, including failures. For D distinct forms among N uses this requires D calls and N applications of findings. Geometry needs measured counts for repeated warnings and a fresh comparison after supplier replacement and undo.

- satisfied: false
