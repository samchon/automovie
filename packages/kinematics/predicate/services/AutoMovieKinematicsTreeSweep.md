# src/services/AutoMovieKinematicsTreeSweep.ts#AutoMovieKinematicsTreeSweep.rest

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Evaluates the rest-pose frames of requested links on an uncoupled kinematic tree in one partial forward sweep (`src/internal/tree-sweep/sweepRest.ts`), returning `null` for empty or coupled rigs so callers can fall back cleanly. Contains no motion-, action-, character-, or rig-specific branches. Delegates frame sweeping to `sweepFrames`. Verified across unrelated rigs, partial link selection, and edit/restore parity in `src/services/AutoMovieKinematicsTreeSweep.test.ts` (earlier results across 935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Immediately returns `null` when `!rig.links.length || rig.couplings?.length`, and builds a `skip` mask over `rig.links` marking only ancestor chains of `wanted` links so unrequested branches are never swept (`a rest sweep returns only the requested links at their declared rest` and `sweep skips mass reads...`, previously passed).
- Direct calculation: reviewed and applied. Single closed-form forward-kinematics pass over the ancestor chains of `wanted` links at rest coordinates with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `rest`.
- Decomposition: reviewed and applied. Exploits tree parent-child topology to skip every link outside the ancestor closure of `wanted`.
- Bounds: reviewed and not applicable. Exact forward kinematics.
- Simplification: reviewed and applied. Reuses `sweepFrames` with a boolean/byte `skip` mask and avoids velocity, derivative, and mass passes entirely.
- Approximation: reviewed and not applicable. Exact rigid-body tree kinematics.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `sweepFrames` directly with no global caches or `WeakMap`, zero playback solves, and exact edit/restore parity (`AutoMovieKinematicsTreeSweep.test.ts`, previously passed).

- satisfied: true

# src/services/AutoMovieKinematicsTreeSweep.ts#AutoMovieKinematicsTreeSweep.sweep

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Performs a single demand-driven forward kinematic sweep over a rig (`src/internal/tree-sweep/sweepTree.ts`), computing requested link frames, coordinate derivatives, link velocities, center of mass, and linear/angular momenta (with unstated-speed and default-water-density warnings only when those outputs are asked). Contains no motion-, action-, character-, or rig-specific branches. Delegates frame propagation to `sweepFrames`, weighing to `weighLinks`, and frame/inertia algebra to `@automovie/geometry`. Exercised across 12 cases in `src/services/AutoMovieKinematicsTreeSweep.test.ts` (earlier results across 935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Uses a partial-tree `skip` mask when `want.links` is specified and `!wantMass`, skips `weighLinks(rig)` completely unless mass/momentum is requested (`massReads === 0` verified both without `want.mass` and when reusing `props.masses` in `sweep skips mass reads...`, previously passed), skips velocities and unstated-speed warnings unless velocities/momenta are asked, and skips unasked link frames.
- Direct calculation: reviewed and applied. Single closed-form forward sweep for poses, analytic Jacobian columns (derivatives), spatial velocities, and rigid-body momenta with zero iterative solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `sweep`.
- Decomposition: reviewed and applied. Independently gates frames (`want.links`), derivatives, velocities, mass, and momenta by caller demand, propagating only ancestor chains of wanted links when mass is unrequested.
- Bounds: reviewed and not applicable. Exact forward kinematics and rigid-body mechanics.
- Simplification: reviewed and applied. Reuses caller-supplied `props.masses` (`massReads === 0`), guards the velocity degree-conversion loop with `if (skip?.[link]) continue;`, and avoids allocating a zero-filled `Float64Array` in `sweepTree.ts`/`sweepFrames.ts` when `stated.rates === null`.
- Approximation: reviewed and not applicable. Exact analytical forward kinematics and derivatives (cross-checked against finite differences in `AutoMovieKinematicsTreeSweep.test.ts`, previously passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Accepts precomputed `props.masses` explicitly (`massReads === 0`), guards skipped links in velocity conversion, skips zero-rate `Float64Array` allocation when `stated.rates === null`, shares `sweepFrames` with `rest`, uses no global caches or `WeakMap`, requires zero playback solves, and preserves exact edit/restore parity (`AutoMovieKinematicsTreeSweep.test.ts`, previously passed).

- satisfied: true
