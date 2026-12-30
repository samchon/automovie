# src/populationRuntime/AutoMovieGeometryPopulationRuntime.ts#AutoMovieGeometryPopulationRuntime.populationInventory

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[populationInventory](../../src/internal/population-runtime/populationInventory.ts) sorts by code-unit ID, keeps original indices for [tellWithin](../../src/internal/population-runtime/tellWithin.ts) and binds [preparePopulationCompiler](../../src/internal/population-runtime/preparePopulationCompiler.ts) once for all declarations. [gatherPopulations](../../src/internal/population-runtime/gatherPopulations.ts) deduplicates identical path and message pairs in encounter order. An unplaceable entry contributes findings while its siblings survive. The last compiled duplicate wins. Integer-like keys follow JavaScript object enumeration rules after insertion.

[Public inventory cases](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#L37) use unrelated layouts. [Inventory recovery cases](../../src/internal/population-runtime/populationInventory.test.ts) exercise the same public entry for shortages, repeated heroes, duplicate IDs and missing model radii. Geometry has no same-revision run or independent consumer comparison.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#L37) is `src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#populationInventory compiles multiple unrelated populations in code-unit order`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: [admitPopulation](../../src/internal/population-runtime/admitPopulation.ts) recovers usable slots before any model work. A valid stated radius skips [modelRootRadius](../../src/internal/population-runtime/modelRootRadius.ts). A model without one needs the rest extent of each part and no mass aggregation. [preparePopulationRepresentation](../../src/internal/population-runtime/preparePopulationRepresentation.ts) measures and digests each requested model ID at most once for the inventory.
- Shape construction: [modelRootRadius](../../src/internal/population-runtime/modelRootRadius.ts) uses the distinct transformed corners of [box](../../src/internal/primitive-meshing/box.ts) for boxes and planes. The centred case needs one norm, otherwise at most eight corner evaluations replace 24 positions and 12 triangles. Other shapes retain the general placed mesh path. Independent vertex extrema are pending. Promoted slots use [prepareInstanceTransform](../../src/internal/population-runtime/prepareInstanceTransform.ts) without palette, trait or visibility draws.
- Spatial queries: [reachesFootprint](../../src/internal/population-runtime/reachesFootprint.ts) keeps candidates for both the anchor and occupied bounds. The compiler scans each polygon’s extrema once per inventory and compares them against each new population’s own bounds and anchor. It uses the world reader’s scale-dependent rim and rejects only gaps confirmed by both comparisons. [preparePopulationTerrain](../../src/internal/population-runtime/preparePopulationTerrain.ts) shares each lean and height hit. At the anchor the reader takes the normal from the datum hit only when a leaning member requests it. [shareWorldSurfaceData](../../src/internal/world-surface-height/shareWorldSurfaceData.ts) binds shared polygons and height rules once per inventory, retaining each subset’s tie order. Equal-height ties retain the first declaration. Independent witness and visit counts are pending.
- Coupling: [createPreparedLayouts](../../src/internal/population-formation/createPreparedLayouts.ts) supplies admission, placement and heading with the same local paths and samplers. [summarizeCompiledSlotChunks](../../src/internal/population-runtime/summarizeCompiledSlotChunks.ts) streams positions unless a world surface filter needs all XZ extrema first. Sorted heroes consume the same positions, with one chunk decrement per promoted slot. [prepareGridMask](../../src/internal/population-formation/prepareGridMask.ts) uses one layer of accepted ordinals for both admission and placement.
- Numerical decisions: [prepareScatter](../../src/internal/population-formation/prepareScatter.ts) visits fixed offsets around binary cells even when a cell ordinal exceeds consecutive integer precision. [compareScatterGaps](../../src/internal/population-formation/compareScatterGaps.ts) resolves ambiguous squared distances on a common grid and keeps the earlier candidate at a tie. [strewTriangles](../../src/internal/population-formation/strewTriangles.ts) scales extreme face weights before the seeded draw. [createCompiledSlotSummary](../../src/internal/population-runtime/createCompiledSlotSummary.ts) shares the running weight across axes and uses a same-sign difference update if the weighted sum overflows. Independent predicates and error counts are pending.
- Approximation: Compare the compiled bounds, centroids, hero transforms, model radii, ordered findings and digest with an independent placement at identical inputs. A retained radius describes the supplied rest mesh or declaration. It does not bound animated deformation.

For N members, H heroes, C chunks and D distinct model IDs the source gives N placements, at most D radius measurements, one hero sort and H chunk assignments in place of C × H membership checks. A repeated measurement per occurrence exceeds the D bound for shared models. [Public work cases](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#L270) change spacing at 8 and 16 members but do not count model builds, surface visits or allocations.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Admission and placement share prepared grid and scatter data in one compilation. [preparePopulationRepresentation](../../src/internal/population-runtime/preparePopulationRepresentation.ts) reuses radius results and model digests while creating separate levels for each prototype. It reports invalid shared radii at use, leaving path and message deduplication to the inventory. No map survives the request. Compare fresh inventories after radius, layout, seed and terrain edits and undo. Appearance-only and mass-only edits require a retained caller control to demonstrate zero shape rebuilds. The [public spacing edit](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#L300) cannot establish that result.

- satisfied: false

# src/populationRuntime/AutoMovieGeometryPopulationRuntime.ts#AutoMovieGeometryPopulationRuntime.selectInstancePrototype

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[selectInstancePrototype](../../src/internal/population-runtime/selectInstancePrototype.ts) chooses a borrowed entry by explicit name or by population seed and slot. A missing name precedes weight findings. [evaluateConstraint](../../src/internal/validation-diagnostics/evaluateConstraint.ts) supplies a null value for an empty table. [gatherPopulations](../../src/internal/population-runtime/gatherPopulations.ts) preserves a surviving choice on other failures.

[Public selection cases](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#L12) exercise explicit, weighted and empty tables. [Runtime cases](../../src/populationRuntime/AutoMovieGeometryPopulationRuntime.test.ts#L468) vary seeds and zero shares. [Recovery](../../src/internal/population-runtime/populationInventory.test.ts) checks missing names before zero-total findings. No current run proves the results.

The [public control](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#L12) is `src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#selectInstancePrototype selects weighted/explicit prototypes and reports empty tables`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A first matching name in [selectInstancePrototype](../../src/internal/population-runtime/selectInstancePrototype.ts) bypasses weights entirely. The repeated [prepareSelectInstancePrototype](../../src/internal/population-runtime/prepareSelectInstancePrototype.ts) only builds its name index on a named probe and only prepares weights on a draw. Neither branch asks for geometry or mass.
- Shape construction: Prototype records are selected by identity. No mesh, level digest or radius is requested.
- Spatial queries: Slots select seeded draws without a spatial witness. Weighted selection needs an ordered cumulative threshold search.
- Coupling: An explicit first match wins regardless of weights. A missing name reports its finding before falling back. [prepareInstanceDraw](../../src/internal/population-runtime/prepareInstanceDraw.ts) records every invalid weight in declaration order. Without a positive weight it reports the zero total and returns the first choice.
- Numerical decisions: The seeded fraction has a 32-bit numerator. Compare the ticket strictly against cumulative positive shares, reserving residuals for the last one. For overflow, very small totals and ambiguous rounded boundaries, [finiteBinary64Grid](../../src/internal/binary64/finiteBinary64Grid.ts) gives exact integer shares for the comparison. An independent exact draw control is outstanding.
- Approximation: Selection is discrete. No spatial tolerance excuses a different choice, reordered finding or changed seed stream.

With P prototypes and K positive shares, require zero weight reads for a successful name and at most ceil(log2 K) threshold probes after preparation when K is positive. The original scan can visit K thresholds per draw. [Public read counts](../../src/populationRuntime/AutoMovieGeometryPopulationPublic.test.ts#L270) bound table accesses by 3P for P of 8 and 16. They do not measure those branch costs or extreme totals.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A one-shot choice releases its lookup data at return. [preparePopulationSlot](../../src/internal/population-runtime/preparePopulationSlot.ts) needs one reusable selector for many members. A prepared reader takes a shallow copy of the ordered choices and binds the seed at preparation. The borrowed records must stay stable for that reading. A new preparation after edits uses the new order and seed. The name map, cumulative weights and optional exact sums are built at most once for that selector. An ambiguous comparison can trigger a first exact conversion of K weights. Later probes reuse it without rereading authored weights. The public seed edit and undo need a current result plus independent checks for name edits, weight edits and ordered failures.

- satisfied: false
