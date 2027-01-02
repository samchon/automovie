# src/model/IAutoMovieGeometryPartInput.ts#IAutoMovieGeometryPartInput.resolveCarrier

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`resolveCarrier` declares the callback requesting the active carrier at an authored attachment path, consumed by `src/internal/part-model/assemblePartModel.ts#assemblePartModel` through `finishPartLaws` and `readPartCarrier` (`src/internal/model-compiler/readPartCarrier.ts`). It handles every admitted attachment path and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the active carrier for the requested attachment occurrence is requested.
- Shape construction: No shape is constructed by the callback contract; the returned carrier is used to place mounts.
- Spatial queries: Carrier lookup is by authored attach path, not geometric search across unrelated parts.
- Coupling: Attachment path and source path are coupled in the request so carrier selection matches the compiled occurrence.
- Numerical decisions: Returned carrier frames are read as binary64 transform data; invalid carrier declarations produce findings in assembly.
- Approximation: No approximation is applied by the input contract.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`assemblePartModel` invokes the resolver when binding an occurrence's carrier without caching results across separate assemblies; callers may memoize their own declaration lookup outside Geometry state.

- satisfied: true

# src/model/IAutoMovieGeometryPartInput.ts#IAutoMovieGeometryPartInput.resolve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`resolve` declares the resolver returning a raw root occurrence for a `"part-model"` reference id, consumed by `src/internal/part-model/assemblePartModel.ts#assemblePartModel` (`declarationOf`). It handles every referenced id, returns null when absent and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the raw declaration for the requested reference id is returned.
- Shape construction: No shape is constructed by the callback; assembly compiles the returned use.
- Spatial queries: No spatial query is performed.
- Coupling: Reference id and occurrence path are coupled in assembly so each occurrence binds its own declaration.
- Numerical decisions: No numerical computation is part of the resolver contract.
- Approximation: No approximation is used by the declaration lookup.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`assemblePartModel` memoizes declaration responses inside one assembly (`declarations` map) keyed by id like the compiled record contract; no cross-request Geometry cache is retained.

- satisfied: true

# src/model/IAutoMovieGeometryPartInput.ts#IAutoMovieGeometryPartInput.resolveCompiled

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`resolveCompiled` declares the resolver returning an already-compiled immutable part-model record for a reference id and occurrence path, consumed by `src/internal/part-model/assemblePartModel.ts#assemblePartModel` (`preparedParts` reuse). It serves every admitted reference and computes no mass or inertia itself.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the compiled record for the reference occurrence is requested.
- Shape construction: No geometry is rebuilt for a returned record; `subtreeFromCompiled` reuses its tables and geometry.
- Spatial queries: No spatial query is performed.
- Coupling: Reference id and occurrence path are coupled so compiled records with path-dependent scaling bind the correct copy.
- Numerical decisions: A returned record's mass/geometry tables are used as stored; assembly only transforms them for the occurrence.
- Approximation: No additional approximation beyond the returned compiled record.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A non-null returned record is reused directly and prepared once per assembly (`preparedParts`), avoiding child subtree rebuild; no hidden global cache exists.

- satisfied: true

# src/model/IAutoMovieGeometryPartInput.ts#IAutoMovieGeometryPartInput.resolveCopy

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`resolveCopy` declares supplying the bound use of one keyed copy by occurrence path, consumed by `src/internal/part-model/assemblePartModel.ts#assemblePartModel` when expanding groups/copies. It handles every admitted copy path, falling back to the authored use when absent or null, and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the bound copy use for the given occurrence path is requested.
- Shape construction: No shape is constructed by the callback; the returned use drives assembly of that copy.
- Spatial queries: No spatial query is performed.
- Coupling: Occurrence path and copy index are coupled so each keyed copy receives its own values/choices.
- Numerical decisions: Returned values/units are bound through the normal expression/unit pipeline in assembly.
- Approximation: No approximation is introduced by the copy resolver contract.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The resolver is called at least once per keyed copy during one assembly; no result caching or global state is performed by Geometry beyond the current call.

- satisfied: true

# src/model/IAutoMovieGeometryPartInput.ts#IAutoMovieGeometryPartInput.formsOf

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`formsOf` declares supplying the forms of one bound shape as `AutoMovieGeometryModel.buildForms` answers, consumed by `src/internal/part-model/assemblePartModel.ts#assemblePartModel` (`resolveFormResult`). The option allows callers to reuse externally prepared forms; it computes no mass or inertia itself.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the forms of the supplied bound shape are requested, with child forms supplied through the resolver context.
- Shape construction: The callback returns form records equivalent to `modelForms`; assembly reuses them for solids and drawing without re-running formation.
- Spatial queries: No spatial query is performed by the callback contract.
- Coupling: Shape and physical flag identify the request; pattern children are resolved before invoking the callback so responses remain consistent with the tree.
- Numerical decisions: Form numeric fields are used as returned; assembly caches successful forms per shape identity inside the call.
- Approximation: No additional approximation is applied by the assembly when using returned forms.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Returned forms are cached per canonical shape identity within the assembly call (`formsCache`/`formedCache`) and reused across occurrences; no cross-request cache is kept. Note the assembly's rig path still inherits form volume/inertia computation as recorded under `AutoMovieGeometryModel.assemblePart`.

- satisfied: true
