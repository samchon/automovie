# src/geometry/curve/AutoMovieGeometryCurveAssembly64.ts#AutoMovieGeometryCurveAssembly64.IFactory.construct

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller supplies the construct callback on a region factory. The generator binds incoming publications to that region’s chart before passing the context and map to the callback. A source has an empty map.

Source and cases include [AutoMovieGeometryCurveAssembly64.IFactory.construct](../../../src/geometry/curve/AutoMovieGeometryCurveAssembly64.ts), [engineCurveAssembly64](../../../src/internal/curve/engineCurveAssembly64.ts), [generate](../../../src/internal/curve/engineCurveAssembly64/generate.ts) and [AutoMovieGeometryCurveParentContext.test.ts, line 82](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L82) and [generator cases](../../../src/internal/curve/engineCurveAssembly64/generate.test.ts).

The earlier record reports 167 cases passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#resolves hierarchical rigid frames, transforms points/directions, authenticates boundaries and assembles DAGs across scales`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For V valid factories and E edges expect V invocations and E incoming bindings. Compare a diamond with recursively generating both ancestors for every endpoint. Count arbitrary work inside the callbacks separately. Count the requested construction separately from mesh emission and mass aggregation, neither of which this step requests.
- Shape construction: The callback owns any new geometry. The dispatcher supplies its bound curves and resolved frames.
- Spatial queries: Incoming edges select upstream publications by ID, without spatial matching.
- Coupling: Each owner publishes before its consumer runs. Independent factories still need deterministic ordering.
- Numerical decisions: Compare an independently ordered graph and local frame transforms. A callback exception must prevent a partial assembly from escaping. The dispatcher cannot roll back side effects inside caller code.
- Approximation: The handoff preserves complete boundary coefficients. Any approximation inside a caller callback requires separate evidence.

The work comparison for `construct` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One generation shares its context and original publication tokens. After an incoming frame edit compare the bound coefficients and callback trace with a fresh generation, then repeat after restoration. Current evidence does not establish the full reuse and invalidation comparison for `construct`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryCurveAssembly64.ts#AutoMovieGeometryCurveAssembly64.generate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The generator resolves frames, orders region dependencies and returns both original factory results and authenticated publications. A missing factory or cyclic dependency must fail before incomplete publication.

Source and cases include [AutoMovieGeometryCurveAssembly64.generate](../../../src/geometry/curve/AutoMovieGeometryCurveAssembly64.ts), [engineCurveAssembly64](../../../src/internal/curve/engineCurveAssembly64.ts), [generate](../../../src/internal/curve/engineCurveAssembly64/generate.ts) and [AutoMovieGeometryCurveParentContext.test.ts, line 82](../../../src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#L82) and [generator cases](../../../src/internal/curve/engineCurveAssembly64/generate.test.ts).

The earlier record reports 167 cases passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryCurveParentContext.test.ts#resolves hierarchical rigid frames, transforms points/directions, authenticates boundaries and assembles DAGs across scales`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Build adjacency and traverse each edge a bounded number of times in orderRegions. Include the final sort by pass and declaration order. The reverse chain control compares edge reads with repeatedly rescanning pending regions. Count the requested construction separately from mesh emission and mass aggregation, neither of which this step requests.
- Shape construction: Assemble the returned region records and authenticate each outgoing boundary. The dispatcher creates no faces.
- Spatial queries: Look up frames and edges by key. Graph ordering requires no geometric pruning.
- Coupling: Kahn traversal resolves dependencies before the stable pass order is applied. A remaining dependency cycle must refuse.
- Numerical decisions: Use a reference pass traversal of the forty-region chain and a graph with same-pass ties. Compare the order, original result identities and first missing or duplicate boundary error.
- Approximation: Publication transports the given coefficients. Check transformed controls rather than a sampled surrogate.

The work comparison for `generate` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One context serves all bindings in this assembly. The maps depend on frames, factories, edges and returned boundaries. Repeat after an edge edit and undo to check for stale publications. Current evidence does not establish the full reuse and invalidation comparison for `generate`.

- satisfied: false
