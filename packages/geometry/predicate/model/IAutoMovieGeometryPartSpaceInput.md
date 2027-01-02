# src/model/IAutoMovieGeometryPartSpaceInput.ts#IAutoMovieGeometryPartSpaceInput.assembleUse

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`assembleUse` declares supplying the settled assembly for a bound use and occurrence path, consumed by `src/internal/part-model/resolvePartSpace.ts#resolvePartSpace` instead of calling `assemblePartModel` directly when available. It covers every admitted use/path and computes no mass or inertia itself.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the assembly result for the exact bound use and path is requested.
- Shape construction: The callback owns assembly; `resolvePartSpace` uses its result as the assembly for placement and reuse.
- Spatial queries: No spatial query is performed by the callback contract.
- Coupling: Root use and space/occurrence path are coupled in the request so each occurrence binds its own assembly.
- Numerical decisions: Assembly result values and findings are passed through the resolver's result handling.
- Approximation: No approximation is added by the interface contract.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Returned assemblies are recorded per root/scope in the resolution cache and reused for later queries in one resolution; undefined falls back to `assemblePartModel` with the documented readers, and no global cache is created by Geometry.

- satisfied: true

# src/model/IAutoMovieGeometryPartSpaceInput.ts#IAutoMovieGeometryPartSpaceInput.resolveCompiled

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`resolveCompiled` declares resolving a referenced `part-model` id at an occurrence and space path to a compiled record, consumed by `src/internal/part-model/resolvePartSpace.ts#resolvePartSpace` and passed into `assemblePartModel`. It serves every admitted reference/path and computes no mass or inertia itself.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the compiled record for the reference occurrence is requested.
- Shape construction: Returned compiled geometry is reused by assembly without rebuilding the referenced subtree.
- Spatial queries: No spatial query is performed by the callback contract.
- Coupling: Id, occurrence path and space path are coupled so repeated spaces distinguish their occurrences and path-dependent scale stays correct.
- Numerical decisions: The returned compiled record's tables are used as stored; resolver path uses assembly's normal transform handling.
- Approximation: No approximation is added by the interface contract.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Non-null compiled records are reused directly by `assemblePartModel` and the resolver's assembly cache; the path-dependent flag prevents unsafe reuse across differing bindings, and no hidden global cache exists.

- satisfied: true

# src/model/IAutoMovieGeometryPartSpaceInput.ts#IAutoMovieGeometryPartSpaceInput.resolveCopy

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`resolveCopy` declares supplying the bound use of one keyed copy by occurrence and space path, consumed by `src/internal/part-model/resolvePartSpace.ts#resolvePartSpace` and forwarded to `assemblePartModel`. It handles every admitted copy path and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the bound use for the requested occurrence path is requested.
- Shape construction: No shape is constructed by the callback; the returned use controls assembly for that copy.
- Spatial queries: No spatial query is performed.
- Coupling: Occurrence path and enclosing space path are coupled so repeated spaces and keyed copies resolve distinct uses.
- Numerical decisions: Returned values/units enter the shared binding pipeline unchanged.
- Approximation: No approximation is added by the interface contract.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The forwarded callback is used during assembly for each affected copy; results are part of the per-resolution assembly cache when path-independent, with no hidden module-level cache.

- satisfied: true

# src/model/IAutoMovieGeometryPartSpaceInput.ts#IAutoMovieGeometryPartSpaceInput.scaleOf

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`scaleOf` declares supplying the effective positive uniform scale for one scoped occurrence or opening path when the caller pre-compiled and stripped `use.scale`; absent, resolvePartSpace reads `use.scale` directly. It handles every admitted path and computes no mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the positive uniform scale or undefined for the requested path is returned.
- Shape construction: No shape is constructed by the callback; the supplied scale scales part geometry through the resolution pipeline.
- Spatial queries: No spatial query is performed.
- Coupling: Scoped path and resolved space declaration are coupled so scaling applies to the correct occurrence or opening.
- Numerical decisions: The returned scale is consumed by the positive uniform scale admission; invalid values are handled by the resolver's normal validation.
- Approximation: No approximation is applied by the contract.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The resolver queries the callback for the scoped path once while resolving that occurrence/opening and applies the scale when constructing the result; no hidden global cache is kept.

- satisfied: true
