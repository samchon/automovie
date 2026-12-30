# src/geometry/surface/AutoMovieGeometryPatchNetwork.ts#AutoMovieGeometryPatchNetwork.build

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryPatchNetwork.build](../../../src/geometry/surface/AutoMovieGeometryPatchNetwork.ts), through [buildPatchNetwork.ts](../../../src/internal/patch-network/buildPatchNetwork.ts), joins weighted disk patches through oriented shared Bézier sides. The same incidence rules serve a planar patch and a curved saddle. It returns adjusted side counts and the mesh or the offending input path.

[AutoMovieGeometryPatchNetwork.test.ts](../../../src/geometry/surface/AutoMovieGeometryPatchNetwork.test.ts) covers parity, fixed and free sides, shared lengths and conflicting holds. Earlier evidence at 1e-5 m cannot establish the public 1e-9 m limit. The [held-path cases](../../../src/internal/patch-network/holdPatchLengths.test.ts) concern the solver. Independent end-to-end coverage for overlapping holds and post-refinement residuals remains unverified.

The current changes remain unverified. Independent controls and affected consumer suites remain unverified for this page.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryPatchNetwork.test.ts#two held paths reach 0.60 and 0.85 metres together while conflicting lengths fail` and `src/geometry/surface/AutoMovieGeometryPatchNetwork.test.ts#samples each shared seam curve once, skips hold solver when holds omitted, and preserves edit/undo parity`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Evaluate each adjusted curve once for all incident patches. With no holds, allocate zero dilation modes and run zero length solves. With zero levels skip refinement. No mass is computed.
- Shape construction: evenPatchCounts raises eligible counts before sampling. fillPatch and smoothPatch use the shared boundary. [refinePatchNetwork](../../../src/internal/patch-network/refinePatchNetwork.ts) pins curve rows and inserts one midpoint per undirected edge. Compare seam identity, normalized weights and four child quads per parent per level.
- Spatial queries: Incidence fixes the neighbours. No spatial proximity search or nearest tie is needed. Compare the shared edge count with the sum of side occurrences on two adjacent disks.
- Coupling: [holdPatchLengths](../../../src/internal/patch-network/holdPatchLengths.ts) partitions paths by shared vertex. A single path uses one direct dilation. For blocks of sizes b, the coupled leastRows systems need the sum of b squared matrix entries instead of the square of the total. Preserve the earliest missed original ordinal across groups.
- Numerical decisions: Validate connected paths and positive lengths before moving vertices. The old 1e-5 m acceptance exceeded the published limit. HOLD_LENGTH_TOLERANCE fixes both acceptance and refined-path checks at 1e-9 m. The coupled solve targets one tenth of that allowance.
- Approximation: Compare the actual published polyline in authored order against each prescribed length, including the final edge and all inserted midpoints. A missed limit returns the indexed finding. Check tolerance equality and the next larger residual.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One curve row serves every side orientation. Register each affected point once per connected group and reset it from its original coordinates on every residual call. Change one held length and restore it, comparing the independent component, raised counts and ordered diagnostics with a fresh network.

- satisfied: false
