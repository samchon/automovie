# src/geometry/curve/AutoMovieGeometryIllinois.ts#AutoMovieGeometryIllinois.root

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The total-function wrapper returns a numeric root, the final estimate at the iteration limit or null for a missing bracket. The detailed search retains the distinction.

Source and cases include [AutoMovieGeometryIllinois.root](../../../src/geometry/curve/AutoMovieGeometryIllinois.ts), [findIllinoisRoot](../../../src/internal/numeric-search/findIllinoisRoot.ts) and [AutoMovieGeometryIllinois.test.ts, line 31](../../../src/geometry/curve/AutoMovieGeometryIllinois.test.ts#L31).

The earlier record reports 45 cases passing. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryIllinois.test.ts#finds roots across scales and reports bracket, evaluation and limit refusals`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Forward once to searchIllinoisRoot. A limit already carries the last argument. Re-evaluating the function there would add one callback without improving the estimate. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: The wrapper returns one number or null, with no geometry allocation.
- Spatial queries: This search is scalar. A sign bracket replaces any spatial candidate set.
- Coupling: The detailed search controls the retained endpoint and Illinois damping. The wrapper selects the final value.
- Numerical decisions: Compare a reversed bracket, an analytic linear zero and a nonbracketing pair. A small residual implies a position bound only with a lower bound on absolute slope.
- Approximation: An iteration-limit estimate can have a nonzero residual. Record it separately from convergence to the requested tolerance.

The work comparison for `root` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reduced result reads the detailed outcome once. Change the iteration count and restore it, comparing callback order and the selected final argument. Current evidence does not establish the full reuse and invalidation comparison for `root`.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryIllinois.ts#AutoMovieGeometryIllinois.search

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A nullable callback supplies the residual. The detailed result distinguishes a missing bracket, failed evaluation, limit and successful root, retaining the relevant argument.

Source and cases include [AutoMovieGeometryIllinois.search](../../../src/geometry/curve/AutoMovieGeometryIllinois.ts), [searchIllinoisRoot](../../../src/internal/numeric-search/searchIllinoisRoot.ts) and [AutoMovieGeometryIllinois.test.ts, line 8](../../../src/geometry/curve/AutoMovieGeometryIllinois.test.ts#L8).

The earlier engine suite passed. Geometry still needs independent review and results from the relevant suites and affected consumers on this revision.

`src/geometry/curve/AutoMovieGeometryIllinois.test.ts#bounds function readings against bisection at the same residual`

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Read each valid endpoint once and reuse its residual in foldRootSearch. A failed first endpoint stops before the second. Compare callback counts with reevaluating both endpoints at entry to the fold. The requested calculation needs zero mesh builds and zero mass sums.
- Shape construction: The search produces a scalar result or a structured refusal.
- Spatial queries: Only the active sign bracket is eligible. There are no geometric bound tests.
- Coupling: Repeated retention of one side halves its weight. An unusable interpolation step needs an interior fallback.
- Numerical decisions: Check both endpoint zeros, a null second reading and values on either side of residual tolerance. The endpoint pair is read before the tolerance decision. Test stagnant and reversed brackets separately.
- Approximation: Compare the residual against the requested threshold and the retained bracket against the true root. Keep evaluation failures and limit outcomes distinct.

The work comparison for `search` remains unverified on identical inputs at the stated accuracy. Geometry must record the counts, output differences and any ordered findings together.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Only the current bracket and retained residuals influence the next step. Replace the callback with a failing one and restore it, comparing evaluations and the reported remaining bracket. Current evidence does not establish the full reuse and invalidation comparison for `search`.

- satisfied: false
