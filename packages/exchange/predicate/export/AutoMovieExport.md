# src/export/AutoMovieExport.ts#AutoMovieExport.surfaces

## @evidence .agents/skills/contracts/clauses.md#format-decides

The declared surfaces, their seconds, materials and budgets decide the result. No kind of surface is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

A non-finite vertex in a sample between two kept seconds is dropped with no finding: its distance is NaN, `value > result.value` is false (`src/internal/delivery/surface/simplifySurfaceMotion.ts`, `measure`), so the sample is judged within tolerance and never reaches the attribute check. Repair: check each captured sample for finite positions in `captureSurface` and name the surface, second and vertex.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Key reduction by greatest-distance splitting (Ramer; Douglas and Peucker), glTF 2.0 morph targets and binary32 key times; the budget is the request's and the greatest distance left out is reported.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/delivery/surface/surfaceSource.test.ts` calls the public function with a flag and a curtain, with missing samples and connection changes. Passed in CI `unit (rest)` (job `160235514070`, commit `0c3c9c9833`).

- satisfied: true

# src/export/AutoMovieExport.ts#AutoMovieExport.garmentSurfaces

## @evidence .agents/skills/contracts/clauses.md#format-decides

The recorded history, finish and seconds of each layer decide the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

It states the record without computing on it: a layer without recorded seconds is read at its first and last one and reported as lost, and a sample of another second or surface is null.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

No method, constant or tolerance; it restates the record.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/delivery/admission/garmentExport.test.ts` calls it on one mesh shape. Repair: add layers of unrelated shapes, sizes and times.

- satisfied: false

# src/export/AutoMovieExport.ts#AutoMovieExport.garmentSource

## @evidence .agents/skills/contracts/clauses.md#format-decides

The request's model and revision, the recorded layers and the second decide the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

It binds one second, so no sample is reduced away. Positions that do not fit binary32 are refused by name (`src/internal/delivery/gltf/planGltfAttribute.ts`, `nonRepresentableFloat`), and a normal with no finite direction is derived from the faces and told (`src/internal/delivery/gltf/prepareGltfNormals.ts`). A finish of another material is told.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

No method or constant of its own.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/delivery/admission/garmentExport.test.ts` uses one mesh shape. Repair: add unrelated garments.

- satisfied: false

# src/export/AutoMovieExport.ts#AutoMovieExport.garment

## @evidence .agents/skills/contracts/clauses.md#format-decides

A rig imported through an external glTF appearance falls back on the human alias table: `resolveExternalRig` at `src/internal/delivery/gltf/decodeExternalAppearance.ts:488` calls `AutoMovieIngestJoints.resolver(linkIds)` with its default `humanoidBoneOfName`, so node names of a human body decide the binding. Repair: take the mapping or naming from the request or declaration and remove the default.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#honest-findings

Unproven: the preparation and writing closure under `src/internal/delivery/gltf/` was not read in full for this statement. Repair: audit each value's path from the source to the file for a finiteness and range check, and state the findings here.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven: the preparation and writing closure under `src/internal/delivery/gltf/` was not read in full for this statement. At least `influences: 4` (`src/internal/delivery/admission/stateExportOptions.ts:53`) and `surfaceTolerance: 0.0005` (`src/internal/delivery/admission/EXPORT_FALLBACKS.ts:13`) lack a sourced origin. Repair: audit the constants of the path and cite each.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/delivery/admission/garmentExport.test.ts` uses one mesh shape. Repair: add unrelated garments.

- satisfied: false

# src/export/AutoMovieExport.ts#AutoMovieExport.admit

## @evidence .agents/skills/contracts/clauses.md#format-decides

A rig imported through an external glTF appearance falls back on the human alias table: `resolveExternalRig` at `src/internal/delivery/gltf/decodeExternalAppearance.ts:488` calls `AutoMovieIngestJoints.resolver(linkIds)` with its default `humanoidBoneOfName`, so node names of a human body decide the binding. Repair: take the mapping or naming from the request or declaration and remove the default.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#honest-findings

Unproven: the preparation and writing closure under `src/internal/delivery/gltf/` was not read in full for this statement. Repair: audit each value's path from the source to the file for a finiteness and range check, and state the findings here.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven: the preparation and writing closure under `src/internal/delivery/gltf/` was not read in full for this statement. At least `influences: 4` (`src/internal/delivery/admission/stateExportOptions.ts:53`) and `surfaceTolerance: 0.0005` (`src/internal/delivery/admission/EXPORT_FALLBACKS.ts:13`) lack a sourced origin. Repair: audit the constants of the path and cite each.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

The `src/internal/delivery/**` tests call it on unrelated models, scenes, skins, animations, geometry and optics, for both glTF and GLB. Passed in CI `unit (rest)` (job `160235514070`, commit `0c3c9c9833`).

- satisfied: true

# src/export/AutoMovieExport.ts#AutoMovieExport.model

## @evidence .agents/skills/contracts/clauses.md#format-decides

The model, recipient, format and clips given by the caller decide the request. No kind of model is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

It states a request and a source from the given model; admission judges their values.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The request defaults include `influences: 4` with no stated origin (`src/internal/delivery/admission/stateExportOptions.ts:53`) and a `surfaceTolerance` of 0.0005 m that rests on an unsourced viewing argument (`src/internal/delivery/admission/EXPORT_FALLBACKS.ts:9-13`). Repair: cite or measure both and state the sizes they hold for.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No test calls `AutoMovieExport.model`; only `docs/export.md` shows it. Repair: add public tests on unrelated models.

- satisfied: false

# src/export/AutoMovieExport.ts#AutoMovieExport.scene

## @evidence .agents/skills/contracts/clauses.md#format-decides

The scene, its models, recipient and format decide the request.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

It states a request and a source from the given scene; admission judges their values.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The request defaults include `influences: 4` with no stated origin (`src/internal/delivery/admission/stateExportOptions.ts:53`) and a `surfaceTolerance` of 0.0005 m that rests on an unsourced viewing argument (`src/internal/delivery/admission/EXPORT_FALLBACKS.ts:9-13`). Repair: cite or measure both and state the sizes they hold for.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

Exercised only through `@automovie/render` on one performance (`packages/render/src/internal/export-production/prepareExportPerformance.ts:74`). Repair: add exchange tests on unrelated scenes.

- satisfied: false

# src/export/AutoMovieExport.ts#AutoMovieExport.write

## @evidence .agents/skills/contracts/clauses.md#format-decides

A rig imported through an external glTF appearance falls back on the human alias table: `resolveExternalRig` at `src/internal/delivery/gltf/decodeExternalAppearance.ts:488` calls `AutoMovieIngestJoints.resolver(linkIds)` with its default `humanoidBoneOfName`, so node names of a human body decide the binding. Repair: take the mapping or naming from the request or declaration and remove the default.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#honest-findings

Unproven: the preparation and writing closure under `src/internal/delivery/gltf/` was not read in full for this statement. Repair: audit each value's path from the source to the file for a finiteness and range check, and state the findings here.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven: the preparation and writing closure under `src/internal/delivery/gltf/` was not read in full for this statement. At least `influences: 4` (`src/internal/delivery/admission/stateExportOptions.ts:53`) and `surfaceTolerance: 0.0005` (`src/internal/delivery/admission/EXPORT_FALLBACKS.ts:13`) lack a sourced origin. Repair: audit the constants of the path and cite each.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No exchange test calls it; it is reached only through `@automovie/render`. Repair: add public tests that write unrelated sources in both containers.

- satisfied: false

# src/export/AutoMovieExport.ts#AutoMovieExport.timeline

## @evidence .agents/skills/contracts/clauses.md#format-decides

The declared cut, its rows, frame rate and the caller's options decide the file.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

`src/internal/delivery/timeline/settleExportTimeline.ts`, `settleTimelineRow.ts` and `settleOtioSchemas.ts` settle contradictory, missing and non-finite rows and name them in the warnings, and every loss is listed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

OpenTimelineIO schemas with their versions; frame times round with the stated IEEE 754-2019 margin.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/delivery/timeline/writeExportTimeline.test.ts` calls the public function on unrelated cuts, rates, blends, layers and retimes. Passed in CI `unit (rest)` (job `160235514070`, commit `0c3c9c9833`).

- satisfied: true

# src/export/AutoMovieExport.ts#AutoMovieExport.writers

## @evidence .agents/skills/contracts/clauses.md#format-decides

A rig imported through an external glTF appearance falls back on the human alias table: `resolveExternalRig` at `src/internal/delivery/gltf/decodeExternalAppearance.ts:488` calls `AutoMovieIngestJoints.resolver(linkIds)` with its default `humanoidBoneOfName`, so node names of a human body decide the binding. Repair: take the mapping or naming from the request or declaration and remove the default.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#honest-findings

Unproven: the preparation and writing closure under `src/internal/delivery/gltf/` was not read in full for this statement. Repair: audit each value's path from the source to the file for a finiteness and range check, and state the findings here.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven: the preparation and writing closure under `src/internal/delivery/gltf/` was not read in full for this statement. At least `influences: 4` (`src/internal/delivery/admission/stateExportOptions.ts:53`) and `surfaceTolerance: 0.0005` (`src/internal/delivery/admission/EXPORT_FALLBACKS.ts:13`) lack a sourced origin. Repair: audit the constants of the path and cite each.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/delivery/writer/listExportWriters.test.ts` lists writers for scene, cut and custom modules and both refusals. Passed in CI `unit (rest)` (job `160235514070`, commit `0c3c9c9833`).

- satisfied: true

# src/export/AutoMovieExport.ts#AutoMovieExport.captureShape

## @evidence .agents/skills/contracts/clauses.md#format-decides

The template, the evaluated frame, part correspondence and weights decide the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

What the frame cannot supply keeps the template's state and is named; a non-finite value or a weight outside binary32 is found by `unfit` and the `fround` check; capture fails only over `captureBytes`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Byte accounting stated on `IShape.captureBytes`; no outside method.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/delivery/shape/exportEditedShape.test.ts` and `packages/render/src/internal/scene-assembly/prepareSceneModel.edited.test.ts` call it on edits with and without rigs, morphs and limits. Passed in CI `unit (rest)` (job `160235514070`, commit `0c3c9c9833`).

- satisfied: true

# src/export/AutoMovieExport.ts#AutoMovieExport.ISurface.sample

## @evidence .agents/skills/contracts/clauses.md#format-decides

The caller's producer answers from its own record; the library passes only the second.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

The sample's vertices are not checked when captured, so a non-finite vertex in a reduced sample is dropped with no finding (`src/internal/delivery/surface/simplifySurfaceMotion.ts`, `measure`). Repair: check positions in `captureSurface`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

No method or constant; null means no sample at that second.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/delivery/surface/surfaceSource.test.ts` supplies unrelated producers, one of them with gaps. Passed in CI `unit (rest)` (job `160235514070`, commit `0c3c9c9833`).

- satisfied: true

# src/export/AutoMovieExport.ts#AutoMovieExport.ITimelineOptions.marker

## @evidence .agents/skills/contracts/clauses.md#format-decides

The caller's function decides color and comment from the declared marker.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

What it leaves out stays as the marker states; its errors propagate to the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

OpenTimelineIO marker color names are listed on `ITimelineMarker.color`; other text is permitted.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/delivery/timeline/writeExportTimeline.test.ts` passes functions that color one marker by id and comment on all. Passed in CI `unit (rest)` (job `160235514070`, commit `0c3c9c9833`).

- satisfied: true

# src/export/AutoMovieExport.ts#AutoMovieExport.IWriteProps.resolve

## @evidence .agents/skills/contracts/clauses.md#format-decides

The caller's function is asked for each admitted resource; its ID and revision decide.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

A throw or null, or bytes of another length or digest, is told as a resource error and the delivery goes without it (`src/internal/delivery/gltf/createExportAdmission.ts`, `readResource`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

SHA-256 of the returned bytes against the admitted digest.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No test passes a resolver. Repair: test present, missing, throwing and changed resources through the public namespace.

- satisfied: false

# src/export/AutoMovieExport.ts#AutoMovieExport.IWriter.admit

## @evidence .agents/skills/contracts/clauses.md#format-decides

The glTF writer's admission reaches the fallback when it is prepared. A rig imported through an external glTF appearance falls back on the human alias table: `resolveExternalRig` at `src/internal/delivery/gltf/decodeExternalAppearance.ts:488` calls `AutoMovieIngestJoints.resolver(linkIds)` with its default `humanoidBoneOfName`, so node names of a human body decide the binding. Repair: take the mapping or naming from the request or declaration and remove the default. The OpenTimelineIO writer keeps the clause.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#honest-findings

Unproven: the preparation and writing closure under `src/internal/delivery/gltf/` was not read in full for this statement. Repair: audit each value's path from the source to the file for a finiteness and range check, and state the findings here.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven: the preparation and writing closure under `src/internal/delivery/gltf/` was not read in full for this statement. At least `influences: 4` (`src/internal/delivery/admission/stateExportOptions.ts:53`) and `surfaceTolerance: 0.0005` (`src/internal/delivery/admission/EXPORT_FALLBACKS.ts:13`) lack a sourced origin. Repair: audit the constants of the path and cite each.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/delivery/writer/listExportWriters.test.ts` calls it only for refused requests of one source. Repair: admit unrelated modules successfully with both kinds of writer.

- satisfied: false

# src/export/AutoMovieExport.ts#AutoMovieExport.IWriterAdmission.prepare

## @evidence .agents/skills/contracts/clauses.md#format-decides

A rig imported through an external glTF appearance falls back on the human alias table: `resolveExternalRig` at `src/internal/delivery/gltf/decodeExternalAppearance.ts:488` calls `AutoMovieIngestJoints.resolver(linkIds)` with its default `humanoidBoneOfName`, so node names of a human body decide the binding. Repair: take the mapping or naming from the request or declaration and remove the default.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#honest-findings

Unproven: the preparation and writing closure under `src/internal/delivery/gltf/` was not read in full for this statement. Repair: audit each value's path from the source to the file for a finiteness and range check, and state the findings here.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven: the preparation and writing closure under `src/internal/delivery/gltf/` was not read in full for this statement. At least `influences: 4` (`src/internal/delivery/admission/stateExportOptions.ts:53`) and `surfaceTolerance: 0.0005` (`src/internal/delivery/admission/EXPORT_FALLBACKS.ts:13`) lack a sourced origin. Repair: audit the constants of the path and cite each.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No test prepares through a writer. Repair: add public writer tests with strict and permitted losses.

- satisfied: false

# src/export/AutoMovieExport.ts#AutoMovieExport.IWriterAdmission.dispose

## @evidence .agents/skills/contracts/clauses.md#format-decides

It only releases what admission holds (`src/internal/delivery/writer/createGltfWriter.ts`, `TIMELINE_WRITER.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

It reads and writes no content.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

No method or constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No test disposes a writer admission. Repair: add one, including a repeated call.

- satisfied: false

# src/export/AutoMovieExport.ts#AutoMovieExport.IWriterPrepared.write

## @evidence .agents/skills/contracts/clauses.md#format-decides

It hands over the files of the plan already made; a strict delivery refuses one with findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

Unproven: the preparation and writing closure under `src/internal/delivery/gltf/` was not read in full for this statement. The OpenTimelineIO writer returns its one stated file. Repair: audit the glTF plan's write path.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven: the preparation and writing closure under `src/internal/delivery/gltf/` was not read in full for this statement. Repair: audit the constants of the glTF write path.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No test writes through a writer. Repair: add public writer tests.

- satisfied: false

# src/export/AutoMovieExport.ts#AutoMovieExport.IWriterPrepared.dispose

## @evidence .agents/skills/contracts/clauses.md#format-decides

It only releases the plan.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

It reads and writes no content.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

No method or constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

No test disposes a prepared writer plan. Repair: add one, including a repeated call.

- satisfied: false
