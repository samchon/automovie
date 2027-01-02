# src/services/AutoMovieKinematicsWayLaying.ts#AutoMovieKinematicsWayLaying.lay

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`lay` delegates to `layWays` (`src/internal/way-playing/layWays.ts`), which lays declared spatial paths, approaches, and authored ground heights (`heightsOfWay`, `layWay`, `timeWay`, `carryBaseWays`) across arbitrary rigs and actions using Geometry and Interface only. Excluded gravity, mass, and hanging-cord equilibrium have been removed: `heightsOfWay` (`src/internal/way-playing/heightsOfWay.ts`) removes `deckUnderWay` and `readHungCord` (`AutoMoviePhysicsCordMechanics`, `staging.staging.gravity`, `rig.mass`), reporting an explicit `uncalculated` finding for loose bodies without authored terrain ground, and `way-playing/playWay.ts` never reads `staging.staging.gravity`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only declared non-rate path statements, their time bounds, and authored terrain grounds are laid, performing zero gravity, mass, cord-equilibrium, or excluded physics work.
- Direct calculation: Way geometry, passes, authored terrain heights, and time bounds are computed directly by `layWay`, `heightsOfWay`, `limitWay`, and `timeWay`.
- Solving: Way durations and key rates are solved purely geometrically against authored speed/acceleration and rig joint limits, with zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Each declared way is laid independently; shared roots and frames use `carryBaseWays` and `joinPasses`, and authored grounds follow per-route `onto` declarations.
- Bounds: Declared speed, acceleration, and joint-rate limits bound way durations; unreachable limits report findings and keep stated times without relaxing tolerances.
- Simplification: `layWays` shares one `clockWay.prepare`, one `rigWeights`, and one `bindStarts` across ways of a staging; loose non-ground bodies emit an immediate O(1) finding instead of running cord equilibrium.
- Approximation: Way curves are fitted to stated tolerances with explicit `undecided` findings for unproved segments; no physical approximation is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`lay` builds way geometry and timing once per call before playback with only call-local helpers (`preparedOrder`, `weights`, `sharedStarts`) and zero module-level cache, agreeing identically across repeated calls.

- satisfied: true
