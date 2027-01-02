# src/services/AutoMovieKinematicsMotionMeasuring.ts#AutoMovieKinematicsMotionMeasuring.trace

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`trace` delegates to `traceMotion` (`src/internal/motion-measuring/traceMotion.ts`), which writes a geometric statement measure as a cubic curve over any rig and action. Excluded mass, equilibrium, and volume measures have been removed from `sourceMeasure` (`src/internal/motion-measuring/sourceMeasure.ts`): `support`, `load`, and `volume` return `sourceOpen` immediately without invoking `prepareBearingMeasure`, `measureMassSupport`, `sourceSupport`, `sourceLoad`, or `sourceVolume`, and `placeFrame` rejects `mass` and `loose` frames.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only the requested measure's cuts and observation points are computed, with shared tracks for repeated reads, and zero mass, gravity, volume, equilibrium, or unrequested collision work runs.
- Direct calculation: Coordinate, distance, angle, direction, speed, travel, cover, comfort, effort, power, and slip measures are read directly from compiled motion curves and frames, while excluded `support`, `load`, and `volume` return `sourceOpen` in O(1).
- Solving: No free pose coordinate is solved, with zero dynamics simulation starts, zero physics fallbacks, and zero weighing.
- Decomposition: `traceMotion` splits curves at source knots and cuts and shares `memoizeTrack` tracks within one call for the same source and interval.
- Bounds: `traceSource` refines pieces until quarter-point observations and derivative bounds fit the supplied tolerance; unproved intervals yield `undecided`, and observed error is reported in `ITraced.error` without relaxing tolerances.
- Simplification: `memoizeTrack`, shared `base.track` for rates and directions, and `sourceTrack` reuse avoid rebuilding tracks; proven range bounds skip redundant sampling.
- Approximation: Cubic fitting is bounded conservatively between samples by derivative bounds or proved ranges; unproved spans are explicitly reported as `undecided`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`trace` creates a fresh context (or uses a caller-supplied request-scoped context) and source per call, retains no module-level cache, and agrees identically across repeated calls and edits.

- satisfied: true
