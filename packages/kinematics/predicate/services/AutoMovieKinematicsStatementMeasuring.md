# src/services/AutoMovieKinematicsStatementMeasuring.ts#AutoMovieKinematicsStatementMeasuring.measure

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`measure` delegates to `measureStatement` (`src/internal/statement-measuring/measureStatement.ts`), which prepares geometric statement asks and sweeps required links through `prepareGround` (`src/internal/statement-measuring/prepareGround.ts`), `sweepScene`, `sweepBodies` (`src/internal/statement-measuring/sweepBodies.ts`), and `measureAsk`. It is generic over rigs and actions, uses Geometry, Interface, and explicit clearance queries only when asked, and excludes mass and centre-of-mass work: `prepareGround` removes `massGroup` and `weighLinks` and keeps `masses` empty, and `sweepBodies` always sweeps with `want.mass: false`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Rows are generated only for asks of the given statement and unknown selection, sweeping only needed links (`want.links`) with zero mass, gravity, volume, equilibrium, or unrequested collision work.
- Direct calculation: Rows and derivatives are computed directly from one `sweepScene` at the pose for all asks of the statement, with no iterative pose solve.
- Solving: No coordinate is solved, with zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Ground preparation is per statement and unions all asks into one pure-kinematic sweep plan; `sweepBodies` sweeps kept-moment bodies shared by asks.
- Bounds: Rows report required tolerance and drift from pose rates; unreadable directions or missing surfaces emit findings and no row without relaxing tolerance.
- Simplification: One scene sweep serves all asks, derivatives reuse the sweep plan, and internal `measureStatement.prepare` shares ground plans within one sample loop.
- Approximation: Row values and derivatives are exact at the evaluated pose; no interpolation or fitting is performed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`measure` builds a fresh pure-kinematic ground and scene per call with zero module-level cache and no precomputed mass tables; repeated calls agree identically with a fresh measurement.

- satisfied: true
