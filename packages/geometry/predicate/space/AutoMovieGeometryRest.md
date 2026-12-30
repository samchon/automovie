# src/space/AutoMovieGeometryRest.ts#AutoMovieGeometryRest.settle

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryRest.settle](../../src/space/AutoMovieGeometryRest.ts) computes a static pose and support points from solids and a given centre of mass in [settleSolids](../../src/internal/solid-rest/settleSolids.ts). A widened point and an assembly with several feet use the same support law.

The [public control](../../src/space/AutoMovieGeometryRest.test.ts#L70) is `src/space/AutoMovieGeometryRest.test.ts#a chair of six solids tipped backward lies flat on its back, with its centre above it`. Geometry has no observed result for the changed revision and its consumers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Use the supplied centre without computing mass. Reject missing or unrepresentable support data before orientation work.
- Shape construction: [modelSolidCore](../../src/internal/model-runtime/modelSolidCore.ts) supplies points and radii. A full solid hull is unnecessary. Only touching points enter the projected outline.
- Spatial queries: Maximizing radius minus rotated height identifies contact. The weld band scales with reach from the centre. Equal XZ contacts collapse on the hull.
- Coupling: [findRestTip](../../src/internal/solid-rest/findRestTip.ts) selects an unstable edge or corner. [turnUntilTouch](../../src/internal/solid-rest/turnUntilTouch.ts) advances to the next support and balance ties receive a warning.
- Numerical decisions: Failure to lower the represented centre and exhaustion of the step budget produce different reasons. Neither establishes stability.
- Approximation: The cap of max(64,4n) for n core points limits work. Its sufficiency for every configuration has no proof, so the warning matters.

Each step rotates n corners and passes only touching ones to the hull. If the starting pose holds, the centre rotates once instead of twice. The pole, box and chair controls still need measured witness heights, stability and warning order.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Corner storage and the outline builder live for the request. Every changed orientation needs new support heights. An identical initial and final orientation reuses the centre. Independent pose edits and undo have no observed parity result.

- satisfied: false
