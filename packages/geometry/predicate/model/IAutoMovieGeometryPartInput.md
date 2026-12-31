# src/model/IAutoMovieGeometryPartInput.ts#IAutoMovieGeometryPartInput.resolveCarrier

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[finishPartLaws.ts](../../src/internal/part-laws/finishPartLaws.ts) passes the active mount to [mountPart.ts](../../src/internal/part-laws/mountPart.ts). The request owns carrier selection. The optional source path identifies the authored attachment, including one declared inside a nested assembly. Geometry computes placement from the supplied measurements, with a finding where the carrier is unavailable.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: No callback is needed for an occurrence without a mount. The declaration distinguishes a simple placement from one requiring clearance.
- Shape construction: The callback supplies existing carrier products. It builds no attached form.
- Spatial queries: Only clearance needs solid geometry. Selection identifies the target joint or site.
- Coupling: Carrier data belongs to the active occurrence. Grounding precedes mounting.
- Numerical decisions: The lookup itself compares no coordinates. Placement uses the measured frame.
- Approximation: The carrier contract retains the original solids and frames.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A placement requests its carrier through the supplied resolver. The assembly applies the resulting transform once to root rows and first joints. Pose reads use the resulting tables and make no further carrier requests. Revision and dependency tracking belong to the requesting session.

- satisfied: true

# src/model/IAutoMovieGeometryPartInput.ts#IAutoMovieGeometryPartInput.resolve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`resolve` gives `src/internal/part-model/assemblePartModel.ts` the declaration behind a reference by its id. Compiler owns the declarations and Geometry assembles them. A compiled record from `resolveCompiled` still needs the declaration for its detail where neither the use nor its copy states one. A missing declaration leaves the rest of the tree and gives a finding at the use.

`src/model/AutoMovieGeometryModel.test.ts#assemblePart, buildForms, drawForm, finishPartMass, realizePartAppearance, partFreedoms, and part-input callbacks reuse shared builds` follows one reference. The suites and an independent review are still due on the current source, for all three answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. An inline part asks for nothing. A compiled record with a stated detail needs no declaration. A ring of references is refused before the lookup.
- Shape construction: Reviewed and inapplicable to the lookup, which returns a declaration. The forms below it are requested by the assembly.
- Spatial queries: Reviewed and inapplicable. A name chooses the declaration.
- Coupling: Reviewed and applied. The declaration is shared by id. Bindings, units, detail and seed stay with each use.
- Numerical decisions: Reviewed and inapplicable. A missing id is null, and no number decides.
- Approximation: Reviewed and inapplicable. The declaration is taken as it is.

`src/internal/part-model/assemblePartModel.test.ts#keeps the detail that a used model states for its own parts` would fail if the detail of the declaration were lost.

Cases still due: a referenced part with another scale and detail compared with the same part written inline, and the order of findings for a missing and a circular reference beside a sound one.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One assembly keeps each answer by id, null among them, and drops them at its end. R uses of D ids so take D calls instead of R. The present case has one use, and its count of one cannot tell D from R.

Cases still due: the count for repeated and missing ids, and the model after a declaration is changed and changed back, compared with a fresh assembly.

- satisfied: true

# src/model/IAutoMovieGeometryPartInput.ts#IAutoMovieGeometryPartInput.resolveCompiled

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`resolveCompiled` gives `src/internal/part-model/assemblePartModel.ts` a finished record for a reference, by its id and the path of the use. Compiler keeps such records and Geometry places them in the new model. Null falls back to the declaration. The path lets the caller answer differently at each place.

`src/internal/part-model/assemblePartModel.test.ts#prepares repeated compiled geometry once and scopes mirrored copies independently` would fail if two uses shared their names or one took the mirror of the other. The suites and an independent review are still due on the current source, for all three answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. An answered reference builds no form and sums no mass below itself. The masses of the parent are still combined where they are asked for.
- Shape construction: Reviewed and applied. The shapes of the record are shared and placed. Its scale is already in them and is not applied again.
- Spatial queries: Reviewed and inapplicable. Parts and ports are placed by name and frame.
- Coupling: Reviewed and applied. A counter marks an assembly that asked this callback, because its result may depend on the path. The substances of a record are compared with those of the parent once per record.
- Numerical decisions: Reviewed and inapplicable. Null or a record decides, and no number.
- Approximation: Reviewed and inapplicable. The record is used without a fit.

The public model case counts one call and no build of a form for an answered reference.

Cases still due: placed corners and ports of a scaled and turned record compared with the same part built from its declaration, and a substance that conflicts with one of the parent.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The assembly indexes each distinct record once and keeps the index until it ends, so N uses of D records take D indexes and N calls. The calls are not shared, because each has its own path.

Cases still due: a caller that answers one path and gives null for another, and an index count after a record is replaced and put back.

- satisfied: true

# src/model/IAutoMovieGeometryPartInput.ts#IAutoMovieGeometryPartInput.resolveCopy

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`resolveCopy` gives `src/internal/part-model/assemblePartModel.ts` the use that stands at the path of one copy, so an edit can change one copy among many. Keyed copies, rows of a course and scattered copies all ask for it. Null keeps the declared use.

`src/internal/part-model/assemblePartModel.test.ts#takes the bound use of a copy where one is supplied` would fail if the answer were ignored or reached another copy. The suites and an independent review are still due on the current source, for all three answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Without the callback nothing is asked, and rows of a course can share one subtree.
- Shape construction: Reviewed and applied. Copies of equal bound shapes share their forms by content, whichever use supplied them. Different sizes keep their own.
- Spatial queries: Reviewed and inapplicable. The path names the copy.
- Coupling: Reviewed and applied. With the callback, the shared subtree of a course is off, because each row may get another use.
- Numerical decisions: Reviewed and inapplicable. No number decides which use stands.
- Approximation: Reviewed and inapplicable. A use is taken as it is.

The public model case counts one call per copy for 4 and 8 copies and two form builds for both.

Cases still due: two copies with different supplied sizes compared with the same two parts written out, and the same for a row of a course and a scattered copy.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

No answer is kept by the id of the use, which would give one copy the shape of another. K copies take K calls and one build for each distinct bound form.

Cases still due: the builds after one copy is changed and changed back, compared with a fresh assembly.

- satisfied: true

# src/model/IAutoMovieGeometryPartInput.ts#IAutoMovieGeometryPartInput.formsOf

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`formsOf` lets a caller supply the forms of a bound shape, so Compiler can keep them between requests. `src/internal/part-model/assemblePartModel.ts` takes `src/internal/model-form/modelForms.ts` where it is absent. The request holds the shape and whether solids are needed, and for a pattern the forms of its operands. It names no model.

`src/internal/part-model/drawPartForm.test.ts#a caller that keeps forms and drawings gets the same model, builds each once and has them unchanged` would fail if a supplied form changed the model or were changed by it. The suites and an independent review are still due on the current source, for all three answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Requests with and without solids are kept apart, so a drawing alone asks for no solid.
- Shape construction: Reviewed and applied. Equal shapes are built once. Extrusions that differ only in the names of their faces share one build, and their own names are put back afterwards.
- Spatial queries: Reviewed and left to the supplier. A cut or a cast of a pattern is searched there.
- Coupling: Reviewed and applied. The operands of a pattern are built before it and handed over. A shared build with findings is asked for again under the names of the author, so that the findings name what was written.
- Numerical decisions: Reviewed and applied. The key keeps the order of arrays, a signed zero and the kind of a buffer. It decides no sign of a shape.
- Approximation: Reviewed and inapplicable. A kept form is not sampled again.

`src/internal/part-model/assemblePartModel.test.ts#equal keyed extrusions with renamed faces, zones, and nested pattern operands reuse one cached geometry build (#8852)` and `#nested lattices send each distinct bound rule and operand to the caller once (#8852)` count the requests. `#mirrors geometry, outward winding, ports, hinge senses and reuses one formsOf and drawingOf build` checks a mirrored copy.

Cases still due: an outline with a fault below a renamed extrusion, with its findings compared with those of a direct build.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

An assembly keeps only forms without findings, by content, until it ends. `src/internal/part-model/resolvePartSpace.ts` drops the assemblies of an earlier space when the supplier changes, and `src/internal/part-model/resolvePartSpace.test.ts#rebuilds assemblies when formsOf changes across a previous compiled space` would fail if it did not.

Cases still due: the requests after an operand of a pattern is changed and changed back, and the second request of a form with findings, both counted at the supplier.

- satisfied: true
