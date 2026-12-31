# src/services/AutoMovieKinematicsMovementJoining.ts#AutoMovieKinematicsMovementJoining.cut

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Slices one body's `IAutoMovieResolvedPieces` (root place, attitude, coordinates, parted links, and updated `still` initial values) to a subinterval `[start, end]` without changing any polynomial value via `src/internal/piece-joining/cutPieces.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates curve cutting to `cutCurve`, parted-link cutting to `cutParted`, and start-value reading to `@automovie/geometry` (`AutoMovieGeometryCubicPieceOperations.readStagedCurve`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns the original `pieces` object immediately when `start <= pieces.interval.start && pieces.interval.end <= end`, performing zero copies or curve evaluations.
- Direct calculation: reviewed and applied. Re-expresses each active curve over `[start, end]` algebraically via `cutCurve` and updates `still` directly via `readStagedCurve`.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `cut`.
- Decomposition: reviewed and applied. Cuts `place`, `attitude`, each non-null coordinate curve, and `parted` independently.
- Bounds: reviewed and not applicable. Exact polynomial re-parameterization over the requested interval.
- Simplification: reviewed and applied. `src/internal/piece-joining/cutPieces.ts` cuts `coordinates` first and reads `curve.coefficients[0]` directly when `start < end && curve.times[0] === start && value !== 0`, falling back to `readStagedCurve` only to preserve signed zero or boundary cuts.
- Approximation: reviewed and not applicable. Exact cubic polynomial translation (`restartCubicPiece`) up to floating-point rounding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `cutCurve`, `cutParted`, and direct cut start coefficients, returns `pieces` by identity when the interval covers `pieces.interval`, and uses no global caches or `WeakMap`.

- satisfied: true

# src/services/AutoMovieKinematicsMovementJoining.ts#AutoMovieKinematicsMovementJoining.cutCurve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Extracts the sub-curve of an `IAutoMovieStagedCurve` over `[start, end]` without altering values via `src/internal/curve-writing/cutCurve.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates repeat unrolling to `unrollCurve` and knot location, evaluation, and polynomial translation to `@automovie/geometry` (`AutoMovieGeometryCubicPieceOperations.{locateCurvePiece,readStagedCurve,restartCubicPiece}`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns `curve` unchanged when `start <= times[0] && times[last] <= end` without `repeats`, unrolls `repeats` only over `[min(start, end), max(start, end)]`, and allocates only the sliced piece range `[first, final]`.
- Direct calculation: reviewed and applied. Uses `locateCurvePiece` and exact Taylor-shift translation (`restartCubicPiece`) on the first sliced piece only, copying interior pieces verbatim.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `cutCurve`.
- Decomposition: reviewed and applied. Separates repeat unrolling, degenerate/outside clamping (`standCurve`), binary knot search, and single-piece coefficient shifting.
- Bounds: reviewed and not applicable. Exact interval clipping with binary knot lookup.
- Simplification: reviewed and applied. Allocates `outTimes` directly as a `Float64Array` using `subarray` copy, runs `restartCubicPiece` only on the first piece, and guards `if (from !== times[first])` to skip zero-shift restarts at exact knot boundaries.
- Approximation: reviewed and not applicable. Exact polynomial translation up to floating-point rounding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `@automovie/geometry` cubic operations and returns the original curve object by identity when `[start, end]` already contains a non-repeating curve's knot span, with no global caches or `WeakMap`.

- satisfied: true

# src/services/AutoMovieKinematicsMovementJoining.ts#AutoMovieKinematicsMovementJoining.follow

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Concatenates two consecutive `IAutoMovieResolvedPieces` entries of the same body and holder (`front`, `behind`) into one continuous entry via `src/internal/piece-joining/followPieces.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates curve covering, standing, and chaining to `coverTime`, `standCurve`, `chainCurves`, and `chainParted`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Leaves coordinates as `null` when both `front` and `behind` have `null` curves and equal `still` values (`before === null && after === null && first === last`), and leaves `place`/`attitude` as `null` when both inputs are `null`.
- Direct calculation: reviewed and applied. Concatenates knot arrays and cubic coefficient blocks directly via `chainCurves` without solving or resampling.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `follow`.
- Decomposition: reviewed and applied. Chains `place`, `attitude`, each coordinate, and `parted` independently.
- Bounds: reviewed and not applicable. Exact curve concatenation across `[front.interval.start, behind.interval.end]`.
- Simplification: reviewed and applied. `src/internal/piece-joining/followPieces.ts` fast-paths `if (before && after)` in `root(...)` to chain directly without evaluating unused `seam` via `coverTime.valuesAt`.
- Approximation: reviewed and not applicable. Exact polynomial concatenation with no fitting or interpolation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `chainCurves`, `coverTime`, `standCurve`, and `chainParted` with no global caches or `WeakMap`; stationary equal-still coordinates retain `null` without allocating replacement curves.

- satisfied: true

# src/services/AutoMovieKinematicsMovementJoining.ts#AutoMovieKinematicsMovementJoining.isSameFrame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`isSameFrame` compares frame rules, bodies, links, sites, transforms and nested operands structurally. Rebuilding an equivalent frame does not change the answer.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Pure structural comparison that exits on reference equality (`a === b`) or the first differing field.
- Direct calculation: reviewed and applied. Direct recursive field comparison over finite frame AST nodes without evaluation or solving.
- Solving: reviewed and not applicable. Zero solves or simulations run.
- Decomposition: reviewed and applied. Delegates directly to `sameContent` without duplicating frame variant comparisons.
- Bounds: reviewed and not applicable. Bounded by frame expression tree depth.
- Simplification: reviewed and applied. Thin direct delegation to `sameContent` with zero extra allocations.
- Approximation: reviewed and not applicable. Exact structural equality.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`isSameFrame` delegates to `sameContent` on the two supplied frames. A change or undo is compared directly without a retained result.

- satisfied: true

# src/services/AutoMovieKinematicsMovementJoining.ts#AutoMovieKinematicsMovementJoining.layRuns

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Overlays simulated loose-run body pieces (`runs`) onto a played movement (`pieces`), preserving base curves outside run intervals and carrying detached (`parted`) links forward via `src/internal/piece-joining/layRuns.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates interval indexing to `groupPieces`/`indexOverlays`, border collection to `secondsWithin`, and slicing to `cutPieces`/`cutParted`/`chainParted`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. An empty overlay returns the input pieces. Bodies with no intersecting runs retain their entries. A body with no detachments needs no further slicing of parted links.
- Direct calculation: reviewed and applied. Sweeps interval borders with `indexOverlays` and applies `cutPieces` and `coverAll` directly without solving or simulating.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `layRuns`.
- Decomposition: reviewed and applied. Groups overlays by body and sweeps each body's intervals independently using sorted active-overlay maintenance.
- Bounds: reviewed and not applicable. Exact interval partitioning along run borders.
- Simplification: reviewed and applied. `src/internal/piece-joining/layRuns.ts` skips building `originals = groupPieces(pieces)` and the final `parted` pass when neither `pieces` nor `laid` has `parted` links, compacts expired overlays in place inside the sweep, sorts `active` only when a new overlay arrives with `active.length > 1`, and applies stacked overlays in a single `coverAll` allocation instead of copying `coordinates`/`still` per overlay in `reduce`.
- Approximation: reviewed and not applicable. Exact curve slicing and overlay precedence.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `groupPieces`, `indexOverlays`, `cutPieces`, `cutParted`, and `chainParted`, skips parted-link grouping when absent, returns untouched `pieces` lists and untouched body entries by identity, and uses no global caches or `WeakMap`.

- satisfied: true
