# src/services/AutoMovieKinematicsPathTiming.ts#AutoMovieKinematicsPathTiming.integrate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`integrate` delegates to `integrateRate` (`src/internal/path-timing/integrateRate.ts`), writing the integral of a stated rate curve as cubic pieces within tolerance. It is a generic scalar curve integrator using Geometry cubic operations with no mass, gravity, equilibrium or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: It processes only the requested rate/interval and splits only where the rate has knots or ramps; no excluded physics work runs.
- Direct calculation: Cubic Hermite pieces are written directly from rate/value/speed at ends via `writeCubicPiece`; polynomial integration is closed form.
- Solving: No coordinate/target solve or simulation.
- Decomposition: It splits the interval at ramp ends, rate knots and segment boundaries; each segment is subdivided independently by the proven remainder.
- Bounds: The exact quartic remainder `|c3| h^4 / 64` determines subdivision; representable step/precision checks cap subdivision, and unmet error reports `missed`/`missing`.
- Simplification: A degree-3 integral is exact in one piece; `needed = ceil(sqrt(sqrt(missed/tolerance)))` avoids extra pieces, and ramps cap at half the interval.
- Approximation: Uses exact piece integrals at knots and bounded Hermite error between; unrepresentable/zero tolerance reports the residual worst error.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`integrate` is stateless and computes once from the rate curve/ramp/interval; it keeps no cache and returns a playable scalar curve with its findings.

- satisfied: true

# src/services/AutoMovieKinematicsPathTiming.ts#AutoMovieKinematicsPathTiming.time

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`time` delegates to `timePath` (`src/internal/path-timing/timePath.ts`), which cuts a way at rests/corners, finds stretch timings via `timeStretch`/`boundTracks` and joins the progress curve. It is a generic path-timing solver using Geometry math and Interface curves with no mass, gravity, equilibrium or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Cuts occur only at rests/corners; keyed ways are one stretch, and unaffected stretches/cancelled marks avoid work; zero excluded physics work.
- Direct calculation: Stretch durations/progress are computed directly by `timeStretch` and closed-form/full-course solvers; limits are bounded by `boundTracks`.
- Solving: `timeStretch` finds the least/fitting duration for each stretch under speed/acceleration/braking/jerk limits; bracketed root/search stops at tolerance, and no dynamics simulation or physics fallback exists.
- Decomposition: The path is split into independent stretches between rests; durations are shared by `shareDuration` and rejoined by `joinTiming`.
- Bounds: `least`/`most` bounds and stated-duration contradictions are reported; limits give way only as documented with findings, never hidden tolerance widening.
- Simplification: `boundTracks` and `checkPace` validate upfront; keyed ways bypass splitting; repeated curves are unrolled once.
- Approximation: Sampled limits and beating fit use declared tolerance/time resolution; unprovable jerk/shorten cases report `undecided`/`missed` and keep nearest timing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`time` builds its stretch timings once per call and keeps only local maps/readings; it reuses shared `boundTracks`/`passKeys` owners and holds no global cache.

- satisfied: true
