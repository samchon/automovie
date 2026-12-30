# src/model/IAutoMovieGeometryPartInput.ts#IAutoMovieGeometryPartInput.resolve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[resolve](../../src/model/IAutoMovieGeometryPartInput.ts) lets [assemblePartModel.ts](../../src/internal/part-model/assemblePartModel.ts) read a referenced declaration by id while Compiler owns storage. A prepared child can still need the declaration's detail when neither the use nor its copy supplies one. A missing declaration on the raw branch leaves a partial tree and an occurrence finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The active reference stack rejects cycles first. An inline leaf and a prepared reference with explicit detail need zero raw lookups. A miss requiring assembly needs one lookup per distinct id.
- Shape construction: The resolver supplies a use. Only the fallback recurses into its selected part and requests forms. Count these separately from inherited detail lookups.
- Spatial queries: Reference names choose children directly. There is no surface query or witness at this boundary.
- Coupling: The raw value is shared by name. Merged values, units, copy overrides and enclosing detail still bind at the use site.
- Numerical decisions: A missing id is a null value. Compare the order and source paths of repeated missing and cyclic references, including a successful sibling. No geometric sign decides lookup.
- Approximation: No numeric fit substitutes for a declaration. Compare installed transforms with direct inline expansion after overriding scale and detail.

[AutoMovieGeometryModel.test.ts](../../src/model/AutoMovieGeometryModel.test.ts#L122) exercises one raw reference. It cannot distinguish one lookup per id from one per occurrence. The earlier public selection recorded four passes on an earlier working tree. No run covers this working tree.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`declarationOf` retains null and present uses for one assembly. For R repeated uses of D required names it makes D callbacks instead of R. A new resolver or edit starts a new assembly. Geometry lacks measured counts and fresh value and finding comparisons through edit and undo.

- satisfied: false

# src/model/IAutoMovieGeometryPartInput.ts#IAutoMovieGeometryPartInput.resolveCompiled

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[resolveCompiled](../../src/model/IAutoMovieGeometryPartInput.ts) lets [assemblePartModel.ts](../../src/internal/part-model/assemblePartModel.ts) ask for an immutable compiled record by id and occurrence path. Shared child data can be installed at several places with different inherited detail. A null record falls through to the declaration reader.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A hit reuses the child geometry and mass tables. A miss can request both. An independent count must exclude parent aggregation and include any raw detail lookup.
- Shape construction: `prepareCompiledParts` indexes one retained child. `subtreeFromCompiled` scopes its parts, ports and links. The folded reference scale must be applied once.
- Spatial queries: Rebasing a subtree uses identifiers and transforms. It does not choose a nearest part. Compare the placed surface vertices and port frames with raw expansion.
- Coupling: The path dependency counter prevents a result selected at one occurrence from deciding another. A shared child also participates in parent substance conflict checks.
- Numerical decisions: A hit, a miss and a conflicting substance must leave deterministic sibling and finding order. No exact sign is involved in choosing a record.
- Approximation: Reusing a record introduces no interpolation. Check non-unit scale and rotated placements against independently composed frames.

[AutoMovieGeometryModel.test.ts](../../src/model/AutoMovieGeometryModel.test.ts#L122) covers a supplied compiled child. The combined hit, miss and path distinction remain unobserved. The earlier public selection recorded four passes on an earlier working tree. No run covers this working tree.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

For N hits on D distinct records the local preparation map should build D indexes while the resolver still receives each demanded path. Geometry needs counts with a path-dependent null and an explicit detail override, followed by a changed record and undo.

- satisfied: false

# src/model/IAutoMovieGeometryPartInput.ts#IAutoMovieGeometryPartInput.resolveCopy

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[resolveCopy](../../src/model/IAutoMovieGeometryPartInput.ts) supplies [assemblePartModel.ts](../../src/internal/part-model/assemblePartModel.ts) with a bound use at a keyed child path. The normal placement, deferred attachment and repeated-member branches can each ask for it. A null result keeps the authored use.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A copy can override the generating shape. A material-only edit should require no additional form or mass-independent shape build when the producer retains its result. A different shape supplies the positive case.
- Shape construction: Identical bound shapes can share forms after copy selection. Copies with unequal dimensions must keep their individual extents and ports.
- Spatial queries: The path identifies a child directly. Attachments consume its ports after lookup, without a nearest-neighbor choice.
- Coupling: A callback can depend on the ordinal. The shared-copy shortcut is restricted when the callback or ordinal binding can change the result.
- Numerical decisions: Compare path arrays and ordered findings for missing, overridden and deferred children. String path boundaries matter even where the displayed names coincide.
- Approximation: Selection is discrete. Independently transform the two overridden copies and compare final sizes after parent scaling.

[AutoMovieGeometryModel.test.ts](../../src/model/AutoMovieGeometryModel.test.ts#L122) exercises a copy fallback. It supplies no independent oracle for two different successful overrides. The earlier public selection recorded four passes on an earlier working tree. No run covers this working tree.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Retaining a result by raw id would conflate copies. For K demanded copy paths require K valid selections and one clean build per distinct bound physical shape. Geometry lacks a comparison with K explicitly expanded children after replacement and undo.

- satisfied: false

# src/model/IAutoMovieGeometryPartInput.ts#IAutoMovieGeometryPartInput.formsOf

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[formsOf](../../src/model/IAutoMovieGeometryPartInput.ts) passes a bound shape and its physical demand from [assemblePartModel.ts](../../src/internal/part-model/assemblePartModel.ts) to the supplied producer or [modelForms.ts](../../src/internal/model-form/modelForms.ts). A pattern callback receives prepared operands. The space input forwards the same supplier and Compiler can own retention.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: With N identical clean requests and two distinct physical shape keys the target is two builds. Separate the operand builds, aggregate mass requests and the canonical retry on diagnostics.
- Shape construction: [prepareFormIdentity.ts](../../src/internal/part-model/prepareFormIdentity.ts) retains array order, signed zeros and buffer types. Keyed extrusions use canonical labels for construction and restore authored wall keys and paint zones on success.
- Spatial queries: A pattern's cut or cast belongs to the form producer. Compare its retained hits with direct child forms including missed stops. The callback itself selects no spatial candidate.
- Coupling: Generated operands precede their parents. The physical flag belongs to the key. A canonical result carrying findings triggers the authored request to recover source labels.
- Numerical decisions: Use [assemblePartModel.test.ts](../../src/internal/part-model/assemblePartModel.test.ts) for keyed extrusions and repeated leaves. Compare all error and warning paths for an invalid ring and direct evaluation. A content key cannot certify polygon orientation.
- Approximation: Reusing a bound form adds no resampling. Check the final surfaces and placed bounds against the generating shape, including mirrored copies.

[AutoMovieGeometryModel.test.ts](../../src/model/AutoMovieGeometryModel.test.ts#L122) describes two distinct builds under repeated uses. It leaves the diagnostic branch and changed producer unmeasured. The earlier public selection recorded four passes on an earlier working tree. No run covers this working tree.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Only clean results enter the assembly's form map. [resolvePartSpace.ts](../../src/internal/part-model/resolvePartSpace.ts) invalidates previous assembly dependencies when the supplier changes. Geometry needs independent counts for equal, edited and restored pattern operands and a diagnostic retry through Compiler.

- satisfied: false
