# src/services/AutoMovieKinematicsTieCarrying.ts#AutoMovieKinematicsTieCarrying.carry

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`carry` calls `carryBodyTies` (`src/internal/joint-keeping/carryBodyTies.ts`), which returns no state without couplings and otherwise delegates hysteresis/backlash/deadband updates to `AutoMovieGeometryRigRoomOperations.carryTies` using `missesOf` tolerances. It is a generic rig-keeping utility with no mass, gravity, equilibrium or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: With no coupling it returns an empty list without asking allowances; otherwise only rig couplings/coordinates are processed once.
- Direct calculation: Geometry `carryTies` computes the next tie states directly from previous state/values/misses.
- Solving: No coordinate/target pose solve; tie-state update is direct hysteresis.
- Decomposition: Each tie state is updated independently in rig coupling order.
- Bounds: Per-coordinate misses come from `coordinateAllowance`, matching solve/report; no tolerance is changed.
- Simplification: Reuses the caller's `misses` buffer when provided; otherwise computes once via `missesOf`.
- Approximation: Exact discrete hysteresis/backlash update per Geometry; no curve fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`carry` is stateless per call apart from the explicit `before` memory passed by the caller, and returns fresh tie states; no global cache exists.

- satisfied: true

# src/services/AutoMovieKinematicsTieCarrying.ts#AutoMovieKinematicsTieCarrying.missesOf

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`missesOf` delegates to `missesOfModule.missesOf` (`src/internal/finding-placing/missesOf.ts`), filling one allowance per coordinate from `coordinateAllowance`. It is a generic tolerance utility with no mass, gravity, equilibrium or simulation calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: One loop over rig coordinates; no body/span physics work.
- Direct calculation: Each allowance is read directly from `coordinateAllowance`.
- Solving: No solve or simulation.
- Decomposition: Independent per coordinate.
- Bounds: Values use the shared coordinate allowance rules; no tolerance is invented.
- Simplification: Reuses `coordinateAllowance` rather than duplicating unit rules.
- Approximation: Exact per-coordinate allowance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`missesOf` is stateless and returns a fresh array reusable by callers/Geometry.

- satisfied: true

# src/services/AutoMovieKinematicsTieCarrying.ts#AutoMovieKinematicsTieCarrying.valuesAt

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`valuesAt` delegates to `coordinatesAt` (`src/internal/joint-keeping/coordinatesAt.ts`), reading each coordinate of one body at a second/side from stored curves or still values. It is a generic motion reader using Geometry cubic evaluation with no mass, gravity, equilibrium or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only the requested body's coordinates are read; still coordinates are copied without curve reads, and no excluded physics work exists.
- Direct calculation: Values come directly from `readStagedCurve` or the copied `still` array.
- Solving: No solve or simulation.
- Decomposition: One independent read per coordinate in rig order.
- Bounds: Side-aware reads use the curve's exact terminal/side behavior; no tolerance relaxation.
- Simplification: Allocates one output array; constant coordinates avoid curve evaluation.
- Approximation: Exact stored polynomial evaluation; no interpolation error.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`valuesAt` is stateless and shares `coordinatesAt` with other readers that need the same values, avoiding duplicate curve-evaluation logic.

- satisfied: true
