# src/populationRuntime/AutoMovieGeometryPopulationRuntime.ts#AutoMovieGeometryPopulationRuntime.populationInventory

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`populationInventory` delegates through `gatherPopulations` in `src/internal/population-runtime/gatherPopulations.ts` to `src/internal/population-runtime/populationInventory.ts#populationInventory`, compiling each population once in code-unit order of its id and returning every population with at least one placed member. It applies to every admitted inventory request and computes no volume, mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only compiled populations keyed by id and ordered findings are produced.
- Shape construction: Each admitted population's members are resolved by the inventory helper; no new part geometry is constructed beyond the population representation.
- Spatial queries: Member placement uses the supplied population layout data rather than a new global spatial search.
- Coupling: Population identity, member ordering and findings are coupled in one compilation pass so output order is deterministic.
- Numerical decisions: Count and placement arithmetic uses the inventory's binary64 and integer rules; invalid population fields become ordered findings.
- Approximation: No approximation is introduced beyond the population's declared placement representation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Populations are compiled once per call with request-local state; output records are reused by consumers while no module-level cache is kept.

- satisfied: true

# src/populationRuntime/AutoMovieGeometryPopulationRuntime.ts#AutoMovieGeometryPopulationRuntime.selectInstancePrototype

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`selectInstancePrototype` delegates to `src/internal/population-runtime/selectInstancePrototype.ts#selectInstancePrototype`, selecting a named or weighted prototype for one member, reporting a wrong name or weight with the fallback choice, and returning null for an empty table. It handles every admitted population/index input and computes no physical property.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the selected prototype record and ordered constraints findings are produced.
- Shape construction: No shape is constructed; selection reads prototype ids, models and weights.
- Spatial queries: No spatial query is performed.
- Coupling: Explicit name, member index and weighted table are coupled in one selection rule so deterministic selection matches weights and index.
- Numerical decisions: Weighted selection uses the population's deterministic distribution rule and index without rounding ambiguity; wrong weights are reported as findings.
- Approximation: No approximation is used; empty tables yield null and refused names leave a reported fallback.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation reads the supplied population and index per call with no cache; the selected prototype is returned by reference.

- satisfied: true
