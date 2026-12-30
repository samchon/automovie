# src/services/AutoMovieKinematicsTieCarrying.ts#AutoMovieKinematicsTieCarrying.carry

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Evaluates joint tie constraints (slack and ratchet ties) for a body over an active set of tie/lock changes (`src/internal/joint-keeping/carryBodyTies.ts`), delegating tie hysteresis mechanics to `@automovie/geometry` (`AutoMovieGeometryRigRoomOperations.carryTies`). Contains no motion-, action-, character-, or rig-specific branches. Verified across unrelated rigs, scales `[0.05, 10]`, uncoupled zero-read fast path, and edit/restore parity in `src/services/AutoMovieKinematicsTieCarrying.test.ts` (earlier results across 935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Evaluates tie carrying only for the caller's active tie/lock changes on the target body and returns `[]` with zero `values` reads on uncoupled rigs (`AutoMovieKinematicsTieCarrying.test.ts` verifies `valueReads === 0` via `Proxy` on uncoupled rigs, previously passed).
- Direct calculation: reviewed and applied. Delegates piecewise tie propagation directly to `@automovie/geometry` `carryTies` with zero pose solving or physical simulation.
- Solving: reviewed and not applicable. Zero iterative solves or simulations run inside `carry`.
- Decomposition: reviewed and applied. Keeps geometric tie-room hysteresis in `@automovie/geometry` while Kinematics translates staging curves, locks, and tolerance allowances.
- Bounds: reviewed and applied. Computes per-coordinate allowances via `missesOf(rig, tolerance)` respecting linear and angular units.
- Simplification: reviewed and applied. Internal `src/internal/joint-keeping/carryBodyTies.ts` accepts optional precomputed `misses = missesOf(rig, tolerance)`, and the sole multi-call internal caller (`src/internal/staging-playing/readBegunTies.ts:46`) computes `misses` once and passes it into `carryBodyTies` with a plain-loop `Math.min`. Exposing optional `misses` on public `carry` was reviewed and rejected because monorepo public callers (`firstTies.ts:19`, `passTies.ts:42`) invoke `carry` once per boundary rather than in a hot loop.
- Approximation: reviewed and not applicable. Exact piecewise tie propagation up to declared coordinate tolerances.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `@automovie/geometry` `AutoMovieGeometryRigRoomOperations.carryTies` and internal precomputed `misses` threading (`readBegunTies.ts` -> `carryBodyTies.ts`) with no global caches or `WeakMap`, zero `values` reads on uncoupled rigs, zero playback solves, and exact edit/restore parity (`AutoMovieKinematicsTieCarrying.test.ts`, previously passed).

- satisfied: true

# src/services/AutoMovieKinematicsTieCarrying.ts#AutoMovieKinematicsTieCarrying.missesOf

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Builds the per-coordinate tolerance allowance vector (`Float64Array`) for a resolved rig from `tolerance` (`src/internal/finding-placing/missesOf.ts`), delegating unit-aware scaling to positional internal `coordinateAllowance`. Contains no motion-, action-, character-, or rig-specific branches. Verified across unrelated rigs, scales `[0.05, 10]`, and edit/restore parity in `src/services/AutoMovieKinematicsTieCarrying.test.ts` (earlier results across 935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Computes one allowance entry per coordinate on `rig.coordinates` once per rig (`readBegunTies.ts` hoists `missesOf` outside its loop; verified with edit/restore parity in `AutoMovieKinematicsTieCarrying.test.ts`, previously passed).
- Direct calculation: reviewed and applied. Direct O(coordinates) scalar mapping from rig coordinate metadata and staging tolerances with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `missesOf`.
- Decomposition: reviewed and applied. Centralizes coordinate-allowance vector construction so tie carrying and finding placement share identical tolerances.
- Bounds: reviewed and applied. Maps every coordinate to its exact unit-scaled tolerance allowance.
- Simplification: reviewed and applied. `src/internal/finding-placing/missesOf.ts` fills a pre-sized `new Float64Array(rig.coordinates.length)` in a plain `for` loop calling positional `coordinateAllowance(rig, i, tolerance)`, eliminating per-coordinate `{ rig, coordinate, tolerance }` options object allocations and `Float64Array.from` closure overhead.
- Approximation: reviewed and not applicable. Exact tolerance lookup.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Pure stateless builder with zero per-coordinate options allocations and no global caches or `WeakMap`, reused once per rig by `readBegunTies.ts` -> `carryBodyTies.ts`, requiring zero playback solves and preserving exact edit/restore parity (`AutoMovieKinematicsTieCarrying.test.ts`, previously passed).

- satisfied: true

# src/services/AutoMovieKinematicsTieCarrying.ts#AutoMovieKinematicsTieCarrying.valuesAt

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Samples a body's full coordinate vector at a given `second` by combining `still` defaults with active stated/compiled curves (`src/internal/joint-keeping/coordinatesAt.ts`). Contains no motion-, action-, character-, or rig-specific branches. Delegates curve sampling to `readStagedCurve`. Verified across unrelated rigs, scales `[0.05, 10]`, both cut sides, and zero unused-curve reads in `src/services/AutoMovieKinematicsTieCarrying.test.ts` (earlier results across 935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Copies `still` values directly for coordinates with no curve and evaluates `readStagedCurve` only for moving coordinates (`AutoMovieKinematicsTieCarrying.test.ts` verifies `unusedCurveReads === 0` via guarded curves for still coordinates, previously passed).
- Direct calculation: reviewed and applied. Direct piecewise curve evaluation via `readStagedCurve` with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `valuesAt`.
- Decomposition: reviewed and applied. Evaluates each coordinate independently from its curve or still value.
- Bounds: reviewed and not applicable. Exact evaluation at `second`.
- Simplification: reviewed and applied. `src/internal/joint-keeping/coordinatesAt.ts` slices `still` once (`const values = still.slice()`) and writes each active coordinate curve directly into `values` at offset `coordinate` via `readStagedCurve(..., values, null, coordinate)`, removing the per-call `Float64Array(1)` scratch buffer and `still.map(...)`. Grouping by shared knot vectors was reviewed and rejected for this single-instant helper because multi-sample playback uses `AutoMovieKinematicsMotionPlaying.prepare` (`playback.groups`), whereas `valuesAt` runs once at a boundary instant.
- Approximation: reviewed and not applicable. Exact curve evaluation at `second`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `readStagedCurve` writing directly into `still.slice()` with zero reads of unreferenced curves (`unusedCurveReads === 0`), no global caches or `WeakMap`, and zero playback solves (`AutoMovieKinematicsTieCarrying.test.ts`, previously passed).

- satisfied: true
