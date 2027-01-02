# src/services/AutoMovieKinematicsPathLaying.ts#AutoMovieKinematicsPathLaying.admitLink

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`admitLink` delegates to `admitLinkWindow` (`src/internal/path-laying/admitLinkWindow.ts`), a three-valued interval-sweep admissibility rule over supplied open, blocked, and undecided spans. It is a generic timing utility using exact Geometry binary64 arithmetic with no mass, gravity, equilibrium, or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: An empty or invalid domain returns immediately; only supplied interval lists are clipped and merged, with exact O(n log n) sweeps and no excluded physics work.
- Direct calculation: Certain and possible spans come directly from interval union, difference, and duration filtering; no sampling of time occurs.
- Solving: No coordinate or motion target is solved.
- Decomposition: The algorithm separates certain available, possible available, blocked points, and undecided brackets, then intersects and subtracts them in sorted order.
- Bounds: Exact inclusive duration check uses `lowerSum(end,-start) >= crossingSeconds`; points exclude that instant via `upperSum(+MIN_VALUE)`, and `bracket` is retained for undecided spans.
- Simplification: Interval merging and clipping avoids timestamp sampling and removes redundant overlapping spans before span length measurement.
- Approximation: Interval arithmetic is exact; no approximation beyond representable binary64 bounds.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`admitLink` is stateless and computes from props only; it keeps no cache or prepared state.

- satisfied: true

# src/services/AutoMovieKinematicsPathLaying.ts#AutoMovieKinematicsPathLaying.lay

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`lay` delegates to `layWay` (`src/internal/path-laying/layWay.ts`), which lays geometric points, routes, surfaces, and attitudes in space over arbitrary rigs and actions using Geometry splines and transforms. Excluded hanging-cord deck equilibrium (`settleDeck` / `AutoMoviePhysicsCordMechanics.settleSpan`) has been removed from `layWay.ts`: only authored `heights.grounds` are followed by `followHeights`, and any `heights.decks` entry emits an explicit `uncalculated` finding via `refuseWay` with zero gravity, mass, or cord-equilibrium work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Points and keys are processed once in order, zero-length or unsupported pieces are skipped, and `heights.decks` triggers an O(1) finding per deck with zero cord-equilibrium, gravity, mass, or excluded physics work.
- Direct calculation: Place and attitude curves are laid directly by `layPoints`, `layRoute`, `laySurface`, `keyTurns`, and `turnAlong` using Geometry splines and transforms.
- Solving: Geometric spline and height fitting solves only authored curve geometry and ground projection (`followHeights`), with zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Points, routes, surfaces, ground heights (`followHeights`), and corner turns (`keyTurns`, `turnAlong`) are computed in separate geometric stages.
- Bounds: Declared distance and angle tolerances govern spline refinement and `farthest` pass checks without relaxing tolerances; overflowed or infeasible pieces emit explicit findings.
- Simplification: Duplicate adjacent points collapse into one waypoint, zero-length pieces are skipped, and `settleTolerance` normalizes declared tolerances once.
- Approximation: Geometric splines are fitted to stated roundness and tolerance bounds and verified against `farthest` and piece limits, reporting any unrepresented curve explicitly.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`lay` builds its spatial path curves once per call with only local temporary maps (`keyTurns.moments`) and zero global cache, agreeing identically across repeated calls.

- satisfied: true
