# src/model/IAutoMovieGeometryPartAppearanceOptions.ts#IAutoMovieGeometryPartAppearanceOptions.drawingOf

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`drawingOf` declares an optional supplier of the mesh of one bound drawing that reads no part under it, matching `AutoMovieGeometryModel.drawForm`; it is consumed by `src/internal/part-model/realizePartAppearance.ts#realizePartAppearance` and `src/internal/part-model/drawPartForm.ts#drawPartForm`. The callback is a read-only drawing provider and computes no volume, mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the drawing mesh for the supplied form is requested from the callback.
- Shape construction: The callback answers as `drawForm` does; realize-appearance reads it without altering physical geometry.
- Spatial queries: No spatial query is performed by the option contract; mesh placement uses the form's own frame.
- Coupling: Supplied drawing meshes are coupled to form identity in `realizePartAppearance` so every occurrence of a form reuses its drawn mesh.
- Numerical decisions: Returned mesh coordinates are used as supplied; no tolerance or recomputation is applied by the consumer.
- Approximation: No additional approximation; the supplied drawing defines the realized appearance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The callback is invoked only for drawings not already cached in the per-call realization; repeated occurrences of the same form reuse the returned mesh within that realization, with no global cache.

- satisfied: true
