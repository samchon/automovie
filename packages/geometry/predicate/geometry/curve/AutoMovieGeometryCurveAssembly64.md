# src/geometry/curve/AutoMovieGeometryCurveAssembly64.ts#AutoMovieGeometryCurveAssembly64.IFactory.construct

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The author of a region supplies this function. Its inputs are the resolved frames and the boundaries that other regions published for it. Its result is the author's own record with every boundary that the region owns. Assembling parts from shared boundaries is model assembly, and the law of the part stays with its author.

[generate](../../../src/internal/curve/engineCurveAssembly64/generate.ts) calls it once per region with exactly the boundaries that the edges declare. It reads the list of owned boundaries and returns the rest of the record untouched. A region may own no boundary, need none, or do both. The contract therefore fits any number of regions of any form.

[Line 82](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L82) builds two regions on a parent and its child. [Line 451](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L451) builds three on a branched hierarchy with two roots, one of which receives a boundary and publishes another. An [internal case](../../../src/internal/curve/engineCurveAssembly64/generate.test.ts) builds forty regions. The cited cases passed locally.

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#resolves hierarchical rigid frames, transforms points/directions, authenticates boundaries and assembles DAGs across scales`

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#places two branches and a second root apart and passes a boundary between them`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Each region is built once, however many others use its boundaries. Building the regions behind every request again would repeat a shared one for each path that leads to it. What a region computes inside is its author's work.
- Shape construction: Applied. A region receives its neighbours' curves as controls and derivatives, and nothing is sampled between them.
- Spatial queries: Not applicable. Boundaries are addressed by id.
- Coupling: Applied. A region starts only after all regions that own its incoming boundaries, which is the only dependency that the edges state.
- Numerical decisions: Not applicable. No number is compared in passing a boundary on.
- Approximation: None is made in passing a boundary on. The region reads the published controls bit for bit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

All regions of one assembly share its resolved frames and its published boundaries, so none composes a frame or copies a curve again. The boundaries are frozen, and a region cannot change what another one reads. An edited frame or region needs a new assembly, which builds every region anew. The unchanged regions are not kept, because a function supplied by a caller can depend on anything.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryCurveAssembly64.ts#AutoMovieGeometryCurveAssembly64.generate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Rigid frames, directed boundary edges and one function per region give every region, the resolved frames and the published boundaries. Building parts in the order of their shared boundaries is model assembly, which Geometry owns. The frames are at rest, so no motion is compiled.

[generate](../../../src/internal/curve/engineCurveAssembly64/generate.ts) compares names only and gives none of them a meaning. It accepts any graph without a cycle. A repeated region, an edge without both regions, a missing boundary and a cycle throw, all of which are properties of the graph.

[Line 82](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L82) assembles a parent and its child at three scales and refuses a cycle. [Line 451](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L451) assembles three regions on two branches and a second root, declared in reverse. An [internal case](../../../src/internal/curve/engineCurveAssembly64/generate.test.ts) orders forty regions that each need two others. The cited cases passed locally.

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#resolves hierarchical rigid frames, transforms points/directions, authenticates boundaries and assembles DAGs across scales`

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#places two branches and a second root apart and passes a boundary between them`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Ordering V regions with E edges visits each edge a fixed number of times and sorts V places. Passing over the list until every region is done can visit V times E edges. No mesh or mass is requested or built.
- Shape construction: Not applicable. The regions build the shapes, and the assembly returns their results as they are.
- Spatial queries: Not applicable. Frames, edges and regions are found by name.
- Coupling: Applied. Each region counts the owners that it still waits for and becomes ready at zero. Regions that never become ready form a cycle, which throws before any region is built.
- Numerical decisions: Not applicable. Order is decided by whole numbers. Among regions that are ready alike, the declared order decides, so equal input gives an equal order.
- Approximation: None is made. Boundaries are passed on without fitting, and the bound of the frames is judged at the context that resolves them.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One context resolves the frames once for all regions. The order, the incoming edges and the number of owned boundaries of every region come from one pass over the edges, so no region searches the list again. Every table belongs to the call. An edited edge or frame needs a new call, and a published boundary of an earlier one is refused by its context.

- satisfied: true
