# src/services/AutoMovieKinematicsMotionAddition.ts#AutoMovieKinematicsMotionAddition.IRaisedBounds.rates

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IRaisedBounds.rates` is a caller-supplied rate-bound callback used by `raiseFrames` to bound moved frames between knots; it is a host/Geometry measurement callback and Kinematics performs no mass, gravity, equilibrium, or simulation work in this type.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: The callback is asked only for a knot-free interval and returns rate bounds for the entries of `moved`; no body or span work is implemented here.
- Direct calculation: The returned `RateBound[]` is consumed directly by `raiseFrames` for interval bounding.
- Solving: No solver or simulation is implemented in this callback type.
- Decomposition: One call covers one `(start,end)` part for the ordered moved targets.
- Bounds: The callback supplies declared geometric rate bounds; `raiseFrames` reports open intervals as `undecided` when absent.
- Simplification: Bounds are shared for all targets of one raised part through `moved`/`rates`.
- Approximation: Caller-provided bounds are exact-by-contract; Kinematics does not add approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The callback is not cached by Kinematics; `raiseFrames` queries it per knot-free part and uses the result only within that raise calculation.

- satisfied: true

# src/services/AutoMovieKinematicsMotionAddition.ts#AutoMovieKinematicsMotionAddition.IRaisedPart.moved

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IRaisedPart.moved` is the caller-supplied frame-target callback for `raiseFrames`; it returns geometric `IMoved[]` targets at a second and side. It is generic over targets and rigs and performs no mass, gravity, equilibrium, or simulation work in this type.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: It is invoked at the raised part's keys, looks, and instants only; no excluded dynamics work exists here.
- Direct calculation: The callback returns the direct desired frame poses and velocities consumed by `raiseFrames`.
- Solving: The callback itself solves nothing; `raiseFrames` may later call `PoseSolve` for the geometric targets.
- Decomposition: Targets are returned per addition and target and grouped into raised parts by their shared body set.
- Bounds: The callback supplies poses and optional velocities; `raiseFrames` compares them with tolerance without changing it.
- Simplification: Shared look and instant seconds are queried once per part and reused across targets.
- Approximation: The callback returns exact requested frame targets; any pose error is handled by `raiseFrames` refinement and reports.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Kinematics does not cache the callback result outside one `raiseFrames` pass; it is called from the prepared part's look schedule, so unchanged seconds are not recomputed.

- satisfied: true

# src/services/AutoMovieKinematicsMotionAddition.ts#AutoMovieKinematicsMotionAddition.raise

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`raise` delegates to `raiseFrames` (`src/internal/motion-addition/raiseFrames.ts`), solving geometric poses at additive frame targets over arbitrary rigs and actions. `raiseFrames` removes `readsMass` and always sweeps with `want.mass: false` and `masses: []`, and `followMeasures` (`src/internal/frame-adding/followMeasures.ts`) removes `findLed` (`mass-leading`), `stiffLoose`, `readsForce`, and `weighRig`, drafting with `loose: []`. Thus additive frame raising operates purely on geometric targets, frames, and curves with zero gravity, mass, equilibrium, or loose-simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Poses are solved only at addition keys and sampled looks with midpoint checks, and zero mass, gravity, volume, equilibrium, or loose-simulation work runs (`want.mass: false`, `masses: []`, `loose: []`).
- Direct calculation: Frame offsets and recorded differences are projected directly by `raiseFrames`/`openForRaise`; additions are laid as cubic corrections over the finished movement.
- Solving: `raiseFrames` calls pure-kinematic `AutoMovieKinematicsPoseSolve.bind({ kept: true })` strictly for unmet geometric additive frame targets and joint limits, with zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Additions sharing a body are grouped into one `IRaisedPart`; independent parts are solved separately and later folded by `AutoMovieKinematicsMotionFolding`.
- Bounds: Held links keep priority; refinement samples where errors exceed the tolerance share down to time tolerance, reporting unproved spans as `undecided` without relaxing tolerances.
- Simplification: `raiseFrames` solves once per key, shares link sweeps, uses midpoint checks, and skips already-solved seconds.
- Approximation: Raised corrections are cubic Hermite between solved keys with quarter and midpoint verification and optional rate bounds; absent rate bounds are reported explicitly.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`raise` is stateless across requests: `raiseFrames` creates its request-scoped `AutoMovieKinematicsPoseSolve.bind({ kept: true })` and `findPieces.prepare` locally per call, holds no module-level cache, and produces deterministic correction pieces for `MotionFolding`.

- satisfied: true

# src/services/AutoMovieKinematicsMotionAddition.ts#AutoMovieKinematicsMotionAddition.tolerate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`tolerate` delegates to `tolerateFactors` (`src/internal/motion-addition/tolerateFactors.ts`), which bounds a following addition's factor error from its law, size, and tolerance, using `readAddition`, `lawSize`, `greatestSize`, `frameMotion`, and closed-form bounds. It is a generic geometric factor-bound utility with no mass, gravity, equilibrium, or simulation calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only additions that follow measures and have a non-zero greatest factor are processed; zero-factor and unrelated additions cost nothing, and no physics work runs.
- Direct calculation: Non-trailing additions are bounded in closed form by `closedBound`/`restrictWork`; trailing (`lag`) additions are laid only when needed by `addLaws`.
- Solving: No coordinates are solved; `closedBound`/`frameLimit` compute algebraic error bounds and `addLaws` lays curves directly.
- Decomposition: Factor bounds are computed per addition; predecessors of trailing additions are selected by coordinate writers and draws, and frame targets share a size map keyed by frame identity.
- Bounds: Bounds divide target tolerance by worst movement size, taking the minimum across targets and axes; zero size gives the `UNTOLD` fallback rather than infinity.
- Simplification: `greatest` keeps one maximum-factor row per addition; `restrict`/`limit` reuse per-coordinate size maps and closed-form `cubicRange` without evaluating full curves.
- Approximation: Closed-form worst-case bounds of law sizes and frame rates are conservative; exact laid curves are used only for trailing or lag additions, so no unproved sample fit is assumed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`tolerate` computes local maps once per call, reuses `prepareTracks`/`findPieces` and `addLaws` helpers, and retains no state between calls; callers use the returned factor tolerances to measure additions at the needed precision.

- satisfied: true
