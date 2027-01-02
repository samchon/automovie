# src/services/AutoMovieKinematicsTreeSweep.ts#AutoMovieKinematicsTreeSweep.rest

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`rest` delegates to `sweepRest` (`src/internal/tree-sweep/sweepRest.ts`), which reads joint laws alone through Geometry `readRigLaws` and sweeps rest frames for selected links. It is a generic rig placement query with no mass, gravity, equilibrium, or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only links in `wanted` and their ancestors are swept; rigs without links or couplings or with errors return null, and no excluded work runs.
- Direct calculation: Rest coordinate values are read directly from rig laws and `sweepFrames` composes frames once.
- Solving: No inverse or pose solve; forward rest sweep only.
- Decomposition: `skip`/`asked` restrict sweep to requested links and ancestors; map output retains requested ids.
- Bounds: No tolerance is applied; invalid laws return null and report via Geometry.
- Simplification: Skips off-path links via `skip`; sweeps only wanted ancestor chains.
- Approximation: Exact rest forward kinematics; no fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`rest` is stateless per call with no cache; callers reuse its returned map for placement of unchanged rest ends.

- satisfied: true

# src/services/AutoMovieKinematicsTreeSweep.ts#AutoMovieKinematicsTreeSweep.sweep

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`sweep` delegates to `sweepTree` (`src/internal/tree-sweep/sweepTree.ts`), which computes pure forward-kinematic link frames, link velocities, and joint derivative columns over arbitrary rigs and poses using Geometry and Interface only. Excluded mass, centre-of-mass, inertia, and centroidal momentum calculations have been removed from `sweepTree.ts` (`weighLinks`, `sweepMass`, and `AutoMoviePhysicsContentsWeighing` removed; `sweepTree` always returns `mass: null` and emits an explicit `uncalculated` warning if `want.mass` is requested).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Link skipping (`want.links` / `skip` mask) and request flags (`want.velocities`, `want.derivatives`) compute only demanded ancestor chains, and `want.mass` performs zero mass, volume, inertia, or momentum work (`mass: null`).
- Direct calculation: Frames, velocities, and derivative columns are computed directly in one forward pass by `sweepFrames` and `writeDerivative`.
- Solving: No inverse solve; zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: `skip` restricts forward kinematics strictly to requested links and their ancestors down to the root.
- Bounds: Missing pose velocities default to 0 with a warning; requesting `want.mass` emits an `uncalculated` warning without fabricating physical properties.
- Simplification: One forward sweep computes frames, velocities, and derivatives together, skipping all off-chain links.
- Approximation: Exact forward kinematics over the declared joint hierarchy; no fitting or physical approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`sweep` is completely stateless per call, retains no cache, ignores legacy `masses` inputs, and returns fresh arrays agreeing identically across repeated sweeps and arbitrary seeks.

- satisfied: true
