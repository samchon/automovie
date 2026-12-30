# src/model/IAutoMovieGeometryPartSpaceInput.ts#IAutoMovieGeometryPartSpaceInput.assembleUse

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[assembleUse](../../src/model/IAutoMovieGeometryPartSpaceInput.ts) lets [resolvePartSpace.ts](../../src/internal/part-model/resolvePartSpace.ts) ask for an already settled occurrence before local assembly. It passes the bound root and segmented path. A result with errors may still contribute a useful value. Only undefined requests the local fallback.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A supplied result needs zero local child builds and mass aggregations. Count the producer separately. An unresolved unshared root supplies the positive local build.
- Shape construction: The result's parts are placed in the current space. On fallback [assemblePartModel.ts](../../src/internal/part-model/assemblePartModel.ts) handles omitted mass and [finishPartMass.ts](../../src/internal/part-model/finishPartMass.ts) can finish a retained allocation.
- Spatial queries: A preassembled opening still needs its wall fit. A staged replacement keeps its path while suppressing duplicate static geometry. No lookup by distance chooses the result.
- Coupling: The wrapper prefixes relative findings at the use and prepends a hop when a finding already has a dependency chain. Preserve order on partial success and failure.
- Numerical decisions: Compare returned occurrence ids, missing references, via chains and transformed stations with a separately assembled root. No numeric predicate selects the callback branch.
- Approximation: A supplied record is used directly. Check that its scale and mount survive composition without a second application.

[AutoMovieGeometryModel.test.ts](../../src/model/AutoMovieGeometryModel.test.ts#L440) exercises the undefined branch. It does not establish correct rebasing of settled errors and warnings. The earlier public selection recorded four passes on an earlier working tree. No run covers this working tree.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

An external assembler prevents reuse of a previous space's dependency record. The supplier owns any retained assembly. Geometry needs a mixed hit, partial result and fallback in one nested space with fresh comparison after an edit and undo.

- satisfied: false

# src/model/IAutoMovieGeometryPartSpaceInput.ts#IAutoMovieGeometryPartSpaceInput.resolveCompiled

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[resolveCompiled](../../src/model/IAutoMovieGeometryPartSpaceInput.ts) routes [resolvePartSpace.ts](../../src/internal/part-model/resolvePartSpace.ts) through [assemblePartModel.ts](../../src/internal/part-model/assemblePartModel.ts) with the reference name, inner occurrence and separate installed path. A reference below a room and the same name under a wall can resolve differently.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A hit needs no local assembly of the reference. A null result can trigger raw expansion. Count raw detail inheritance independently from shape builds.
- Shape construction: Each compiled child already includes reference scale. Compare attached parts and mass products against an inline child under the same placement.
- Spatial queries: Segments identify the installed child. The later opening fit is independent of reference selection and must still agree with a direct fit.
- Coupling: A consulted wrapper marks this assembly path-dependent, preventing another room's path from reusing its result. The raw resolver remains available for fallback.
- Numerical decisions: Use paths containing a slash and two separate names with the same display spelling. Exact array equality and ordering of the nested findings are required.
- Approximation: No numeric approximation enters the path. Compare the final orientation, size and translated ports of each supplied child after placement.

[AutoMovieGeometryModel.test.ts](../../src/model/AutoMovieGeometryModel.test.ts#L440) observes forwarding in a nested installation. A count alone cannot distinguish the two segment arrays. The earlier public selection recorded four passes on an earlier working tree. No run covers this working tree.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One prepared child can serve repeated references inside the same assembly. A new external resolver disables retained space dependencies. Geometry needs paired lookup traces with one hit and one miss whose path changes and then returns.

- satisfied: false

# src/model/IAutoMovieGeometryPartSpaceInput.ts#IAutoMovieGeometryPartSpaceInput.resolveCopy

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[resolveCopy](../../src/model/IAutoMovieGeometryPartSpaceInput.ts) lets [resolvePartSpace.ts](../../src/internal/part-model/resolvePartSpace.ts) select a bound copy root or a copy inside [assemblePartModel.ts](../../src/internal/part-model/assemblePartModel.ts). At a root it passes the joined occurrence as one element alongside the segmented path. For an inner copy it passes that copy's occurrence alongside the installation path.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A null root answer selects the authored copy via `copyUseOf`. Only the chosen use requires forms and optional mass. Inactive copies require neither.
- Shape construction: The common use can share unchanged shapes. Different overrides can change dimensions, material and ports. Compare with separately bound uses.
- Spatial queries: Copy keys select a frame from the current space. The callback does not search a surface or decide clearance.
- Coupling: An inner callback makes the assembly path-dependent. At a root, the placed copy stores the selected use and compiled result together so a second request cannot substitute a different root.
- Numerical decisions: Compare both path vectors and the resulting warning order with explicitly nested copies. A slash within a key is distinct from a child boundary.
- Approximation: Copy expansion is discrete. Compare final scaled attachment points and mounted extents, including an override followed by fallback.

[AutoMovieGeometryModel.test.ts](../../src/model/AutoMovieGeometryModel.test.ts#L440) specifies forwarding, without an independent control for colliding display paths. The earlier public selection recorded four passes on an earlier working tree. No run covers this working tree.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Repeated demands for a placed copy should assemble it at most once. [resolvePartSpace.test.ts](../../src/internal/part-model/resolvePartSpace.test.ts) covers repeated keyed copies. Geometry needs callback counts with unequal overrides, null answers and restored keys at equal geometry.

- satisfied: false

# src/model/IAutoMovieGeometryPartSpaceInput.ts#IAutoMovieGeometryPartSpaceInput.scaleOf

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[scaleOf](../../src/model/IAutoMovieGeometryPartSpaceInput.ts) allows [resolvePartSpace.ts](../../src/internal/part-model/resolvePartSpace.ts) to recover uniform scale metadata after reference binding has absorbed a scale. Both occurrences and openings ask by path. An absent answer falls through to the selected use.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A supplied factor needs no geometry build or mass pass by itself. Count actual assembly separately and require no second scaling of precompiled shapes.
- Shape construction: The metadata records effective size. The authored geometry and opening cut are already bound. Check both against an explicitly scaled use.
- Spatial queries: Lookup uses the installation path. It never derives scale from a measured bounding box or a spatial query.
- Coupling: A supplied value takes precedence. `effectiveScaleOf` omits identity and nonpositive or unbounded values. It does not emit a new finding at this boundary.
- Numerical decisions: Check an override, undefined, one and an invalid supplied value. Compare the prior binding findings and the optional field independently. This reader assumes the callback supplies a positive factor.
- Approximation: There is no approximate scale inference. Independently compare placed size, opening corners and mount frames under nested factors.

[AutoMovieGeometryModel.test.ts](../../src/model/AutoMovieGeometryModel.test.ts#L440) exercises a callback returning no override. It does not verify a positive supplied scale. The earlier public selection recorded four passes on an earlier working tree. No run covers this working tree.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A callback disables retained space preparations. In the declarative case [resolvePartSpace.test.ts](../../src/internal/part-model/resolvePartSpace.test.ts) describes a scale-only sibling edit and undo. Geometry lacks corresponding callback path counts and a fresh comparison for already folded references.

- satisfied: false
