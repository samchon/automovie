# src/services/AutoMovieKinematicsFrameReading.ts#AutoMovieKinematicsFrameReading.delay

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`delay` delegates to `delayedSecond` (`src/internal/frame-reading/delayedSecond.ts`), which maps a requested second and side to the delayed frame's reading second using `begin` and `firstOf`. It is a rig- and action-independent timing rule with no mass, gravity, equilibrium, or simulation calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: One arithmetic clamp and offset is computed for the single requested frame; no body or span work occurs.
- Direct calculation: `delayedSecond` directly applies the delay and the earliest body start without curves or poses.
- Solving: No coordinate or target is solved and no simulation or physics path exists.
- Decomposition: No body or span decomposition beyond the supplied `firstOf` body-start lookup.
- Bounds: The reading clamps to the earliest existing body second (`stands` flag) and uses the supplied side; no tolerance is altered.
- Simplification: The output is the minimal `IDelayed` record `{second, side, stands}` with no duplicate calculations.
- Approximation: Exact arithmetic time mapping with no interpolation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`delay` is a stateless helper called from frame placement; it prepares nothing, caches nothing, and returns a result solely from its arguments.

- satisfied: true

# src/services/AutoMovieKinematicsFrameReading.ts#AutoMovieKinematicsFrameReading.place

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`place` delegates to `placeFrames` (`src/internal/frame-reading/placeFrames.ts`), the single geometric frame-placement implementation shared by solves, measures, playback, and judging. It is generic over rigs and actions, uses only Geometry and Interface alongside Kinematics link sweeps, and excludes centre-of-mass and loose point-cloud placement: `placeFrame` (`src/internal/frame-reading/placeFrame.ts`) rejects both `frame.type === "loose"` and `rule.type === "mass"` with `refuseFrame("unsupported", ...)`, and `moveFrame` (`src/internal/frame-reading/moveFrame.ts`) computes velocities solely from rigid link twists (`link >= 0`), never reading `mass.velocity`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Placement computes only the requested geometric frames and needed links, doing zero mass, gravity, volume, equilibrium, or loose-simulation work.
- Direct calculation: Fixed, offset, carried, aligned, between, aimed, projected, held, delayed, and base frames are composed directly by `placeFrame`/`placeFrames` and Geometry frame-rule operations.
- Solving: No free coordinate is solved; surface projection is a pure geometric query, with zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: `placeFrames` groups per-body link sweeps and evaluates only frames that read each body.
- Bounds: Surface projection uses the supplied distance tolerance and reports missing or ambiguous placements as findings without relaxing tolerances.
- Simplification: `placeFrames` shares one body sweep across all requested frames and reuses supplied `kept` entries for held frames.
- Approximation: Rigid and derived transforms are exact; surface projection uses the stated tolerance and reports undecided or missing cases explicitly.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`place` is stateless across requests: `placeFrames` builds per-call structures strictly for the current request, retains no module-level cache, and agrees identically across repeated calls and arbitrary seeks.

- satisfied: true
