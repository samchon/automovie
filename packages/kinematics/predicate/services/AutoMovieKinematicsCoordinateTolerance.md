# src/services/AutoMovieKinematicsCoordinateTolerance.ts#AutoMovieKinematicsCoordinateTolerance.allowance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`allowance` delegates to `coordinateAllowance` (`src/internal/least-work/coordinateAllowance.ts`), returning the least overrun a joint/slide/channel may have past its range in its own unit. It is a generic tolerance rule shared by checks and solves, with no action/rig specialization and no mass/gravity/equilibrium/simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: One coordinate is inspected per call; no body/span work and no excluded physics occurs.
- Direct calculation: The result is a direct minimum/coordinate-tolerance lookup from `coordinateTolerance`.
- Solving: No coordinate or target is solved; no simulation or fallback exists.
- Decomposition: It applies one scalar rule independently per coordinate; no decomposition is needed.
- Bounds: Angular joints cap allowance at one milliradian (`Math.min(ANGLE, tolerance.angle)`), while slides/times/channels reuse `coordinateTolerance`.
- Simplification: It reuses `coordinateTolerance` rather than duplicating unit logic.
- Approximation: Exact arithmetic selection; no fitting or interpolation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`allowance` is stateless and lets both solve and report read the same owner function so a pose within allowance is not reported as a breach; it retains no state.

- satisfied: true

# src/services/AutoMovieKinematicsCoordinateTolerance.ts#AutoMovieKinematicsCoordinateTolerance.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`read` delegates to `coordinateTolerance` (`src/internal/least-work/coordinateTolerance.ts`), converting a coordinate's unit/range/statement tolerance into a value tolerance. It is a generic coordinate rule with no action or rig specialization and no mass/gravity/equilibrium/simulation calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: One coordinate is read; there is no span/body loop and no excluded work.
- Direct calculation: It directly chooses channel tolerance, unit tolerance, or one-thousandth of finite range.
- Solving: No coordinate or target is solved.
- Decomposition: The rule is independent per coordinate.
- Bounds: Finite channel range returns `0.001 * width`; unbounded/infinite coordinates return `0`; stated channel tolerance takes precedence.
- Simplification: The unit/channel precedence is a single branch sequence shared by all callers.
- Approximation: The default share is an explicit exact convention (`DEFAULT_CHANNEL_SHARE`), not an error estimate.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`read` is stateless and reuses the shared `channelOf` lookup; all callers read the same tolerance rule, and no cache is kept.

- satisfied: true

# src/services/AutoMovieKinematicsCoordinateTolerance.ts#AutoMovieKinematicsCoordinateTolerance.staging

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`staging` composes Geometry-measured `distance`/`angle` inputs with `DEFAULT_CLOCK_TOLERANCE` (`src/services/AutoMovieKinematicsCoordinateTolerance.ts`) or returns `null` when either is missing/non-finite/non-positive. It is a generic tolerance utility with no dynamics, mass or rig-specific logic.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: A constant number of checks and one object construction; no body/span work.
- Direct calculation: Validity checks and object literal creation only.
- Solving: No solve and no simulation.
- Decomposition: No decomposition is needed.
- Bounds: Returns `null` unless both `distance` and `angle` lie in `(0, Infinity)`, so invalid measurements cannot manufacture tolerances.
- Simplification: Reuses the existing `DEFAULT_CLOCK_TOLERANCE` constant instead of duplicating `0.001`.
- Approximation: No approximation; exact validation of supplied tolerance components.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`staging` is a pure composition with no state or cache; callers can reuse the returned tolerance object wherever the geometry measurements are unchanged.

- satisfied: true
