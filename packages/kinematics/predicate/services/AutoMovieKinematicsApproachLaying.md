# src/services/AutoMovieKinematicsApproachLaying.ts#AutoMovieKinematicsApproachLaying.lay

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`lay` delegates to `layApproach` (`src/internal/approach-laying/layApproach.ts`), which lays each root and coordinate through its solved poses as cubic timed tracks using `listTracks`, `layTrack`, `levelTracks`, `countPassed`, `findBeyond` and `sumTerms`. It is rig-, action- and body-agnostic, derives work from `props.targets`, `props.from` and `props.unknowns`, and runs no mass, gravity, equilibrium or simulation calculation; all curves and findings are direct curve algebra through the public geometry root.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: `layApproach` debits dependencies by target count and unknown count and only builds tracks for the supplied unknowns; absent bodies receive findings instead of work, and no physics path runs.
- Direct calculation: Per-coordinate tracks are built directly by `layApproach`/`layTrack` from target poses and rates, with `prepareUnitStep`/`easedStep` supplying the closed-form eased step.
- Solving: Only scalar speed-direction and peak-share systems in `layTrack`/`levelTracks` are solved per coordinate; there is no dynamics simulation and no physics fallback.
- Decomposition: Each root and coordinate is laid independently with the shared `UnitStep` cache; overlapping terms are combined in `sumTerms` and `listOverTerms`.
- Bounds: `countPassed` compares each curve against stated speed, acceleration and position limits, and `findBeyond` reports every excess by target and second without relaxing tolerances.
- Simplification: `steps` reuses one `prepareUnitStep` per peak share, and `levelTracks` is tried only when a limit or speed pass fails.
- Approximation: Tracks are cubic Hermite pieces joined at target knots; bracket endpoints and midpoints bound between-knot error through the curve construction, with `findBeyond` measuring the actual overshoot at reported extrema.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`lay` performs one preparation pass per call, reuses the per-peak `steps` map and `targetBodies`/`running` indexes inside that call, and keeps no state outside it. It calls no playback reader and rebuilds from its inputs when a target, second or pose changes, so repeated calls agree with a fresh compilation.

- satisfied: true
