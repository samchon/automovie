# src/model/IAutoMovieGeometryPartAppearanceOptions.ts#IAutoMovieGeometryPartAppearanceOptions.drawingOf

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`drawingOf` lets a caller supply the drawing of a form in its local frame, so that Compiler can keep drawings between requests while Geometry keeps none. `src/internal/part-model/realizePartAppearance.ts` calls it for a rigid replacement at high detail and takes `src/internal/part-model/drawPartForm.ts` where it is absent. A finish needs the measured support and a truncation needs the hull, so neither is asked for here. The call depends on the form alone and on no model.

`src/internal/part-model/drawPartForm.test.ts#a caller that keeps forms and drawings gets the same model, builds each once and has them unchanged` compares the model with and without a supplier. It would fail if the supplier changed the result. The suites and an independent review are still due on the current source, for all three answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A part at low detail, one without a drawing and one that deforms ask for no drawing. No physical shape is built and no mass summed on this path.
- Shape construction: Reviewed and applied. One local mesh serves all uses of equal forms. Mirror and scale are applied to a copy at each use.
- Spatial queries: Reviewed and inapplicable. A drawing is chosen by its form. Seams are proved and drawn in a separate step.
- Coupling: Reviewed and applied. The first part of a use takes the mesh and its other cells become clear, so the solids stay as they are.
- Numerical decisions: Reviewed and inapplicable. No sign is decided. Forms are told apart by their content, and a signed zero stays distinct.
- Approximation: Reviewed and left to the supplier. This call adds no fit. The supplied mesh has to keep the chord error of its form.

`src/internal/part-model/assemblePartModel.test.ts#mirrors geometry, outward winding, ports, hinge senses and reuses one formsOf and drawingOf build` checks the turned winding of a mirrored drawing. `src/model/AutoMovieGeometryModel.test.ts#assemblePart, buildForms, drawForm, finishPartMass, realizePartAppearance, partFreedoms, and part-input callbacks reuse shared builds` counts one call.

Cases still due: a supplier whose result has a warning, used by several parts, with the finding expected at each use and in order, and a supplier that fails, with the base drawing expected to stay.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One request keeps the whole result of each distinct form, failures and findings among them, in a map that ends with the request. D distinct forms among N uses so take D calls, where a call at each use would take N. The findings are told again at each use. Keeping drawings between requests is the task of the supplier.

`src/internal/part-model/assemblePartModel.test.ts#realizePartAppearance fast-paths all-low seam-free assemblies with zero part cloning across N vs 2N parts, and partFreedoms/holdsChoice scale linearly` covers the path that asks for nothing.

Cases still due: the count of calls after one form is changed and changed back, compared with a fresh request.

- satisfied: true
