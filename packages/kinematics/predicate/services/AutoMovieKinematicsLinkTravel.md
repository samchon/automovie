# src/services/AutoMovieKinematicsLinkTravel.ts#AutoMovieKinematicsLinkTravel.IPlaces.place

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Writes seven-component rigid transforms `(x, y, z, qx, qy, qz, qw)` for every prepared link at one `(second, side)` into a caller-supplied `Float64Array` buffer (`src/internal/staged-motion/prepareTravel.ts`, `preparePlacing`, `placeLinks`). General across arbitrary rig topologies and carrier hierarchies (`EXCAVATOR_RIG`, `BALL_AND_SLIDE_RIG`, `SIX_LEGGED_RIG`, `FOUR_LEGGED_RIG` in `src/services/AutoMovieKinematicsLinkTravel.test.ts`), delegating per-body evaluation to `placeBody` with zero pose solves. Earlier checks passed (935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Evaluates only the bodies prepared in `order` (and their `sweepLinks`/`activeCoords` when restricted internally) with `wantVelocity = false`, performing zero bound or jerk calculations and zero body-table re-reads from the first `place` read (`prepared places perform zero body-table reads from the first read and preserve edit/restore parity`, previously passed).
- Direct calculation: reviewed and applied. Evaluates prepared curves and forward kinematics in topological carrier-before-child order in one linear pass over `bodies`.
- Solving: reviewed and not applicable. Pure forward kinematics curve evaluation; zero iterative solves or simulations.
- Decomposition: reviewed and applied. Separates frame-only placement (`IPlaces.place`) from travel variation (`vary`) and acceleration (`bend`) bounds.
- Bounds: reviewed and not applicable. Exact point evaluation at `(second, side)`.
- Simplification: reviewed and applied. `src/internal/staged-motion/prepareTravel.ts` `preparePlacing` reuses depth-indexed reentrant scratch `Float64Array[]` buffers and allocates a reentrant `placements` `Map` pool only when `bodies.some(({ curves }) => curves.carrier >= 0)` (passing `null` with zero `Map` allocations when uncarried, and clearing/reusing the pooled `Map` when carried).
- Approximation: reviewed and not applicable. Bit-identical to `AutoMovieKinematicsMotionPlaying` (`the places are those of the player to the last bit, from inside at both ends`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses prepared body lists, curves, reentrant scratch buffers, and pooled `placements` maps (omitted when uncarried) across repeated `place` calls with zero body-table re-reads from the first read, zero global caches or `WeakMap`, zero playback solves, order-independent results, and exact edit/restore parity (`AutoMovieKinematicsLinkTravel.test.ts`, previously passed).

- satisfied: true

# src/services/AutoMovieKinematicsLinkTravel.ts#AutoMovieKinematicsLinkTravel.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Prepares link-hierarchy placements (`"places"` overload) or full continuous clearance travel evaluators (`links`, `first`, `knots`, `jumps`, `place`, `vary`, `bend`, optional `shapes`) over an interval for both in-flight `pieces` and compiled `motion` inputs (`src/internal/staged-motion/prepareTravel.ts`). General across unrelated rigs, held carrier chains, repeating curves, and multi-body trains (`src/services/AutoMovieKinematicsLinkTravel.test.ts`), delegating curve tracking to `trackCurve`, form shapes to `prepareFormShapes`, and clearance proofs to `@automovie/physics` callers with zero pose solves. Earlier checks passed (935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. The `"places"` overload skips `trackCurve`, `trackJumps`, `prepareFormShapes`, `knots`, `jumps`, `vary`, and `bend`; carrier chain traversal visits each body once (`a carrier chain visits %i body declarations once, including shared tails`, `Validate named bodies once and share ordered travel searches for %i clocks`, and `prepared places perform zero body-table reads from the first read`, previously passed).
- Direct calculation: reviewed and applied. Computes carrier-before-child topological order once, shares `grids` across curves with identical knot grids, and computes exact polynomial variation and bend bounds (`varyLinks`, `bendLinks`).
- Solving: reviewed and not applicable. Preparation computes bounds and evaluators directly without iterative pose solving or simulation.
- Decomposition: reviewed and applied. Evaluates each link relative to its carrier so co-moving bodies incur zero relative travel (`two bodies that ride on one that drives do not move against it`, `two wagons 10 mm apart are proven clear with two readings while their train drives 600 m around a curve` asserts `readings === 2`).
- Bounds: reviewed and applied. Certified outward travel and derivative bounds handle partial quaternion turns (`a partial turn uses the norm within the query, including either side of its minimum`) and avoid catastrophic prefix-sum cancellation (`prior motion of %d metres cannot hide a later metre`, `large movement before the query cannot certify clearance across a hidden crossing`).
- Simplification: reviewed and applied. Shares curve knot grids in `grids`, skips non-link and non-form channels when tracking coordinates, and reuses depth-indexed scratch coordinate buffers and carrier `placements` maps in `preparePlacing` (`null` when uncarried; previously passed).
- Approximation: reviewed and applied. Uses certified conservative motion bounds (`vary`, `bend`) so `@automovie/physics` clearance proof never misses a crossing and splits only where bounds leave a span undecided (`no link covers more than its bound, and a joint of one axis covers all of it`, `no link is faster or bends harder than its bound, over knots too`, previously passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepares curve tracks, knots, jumps, reentrant scratch buffers, and pooled carrier maps once in `prepare()` before queries, performs zero body-table re-reads or rebuilds from the first read, uses zero global caches or `WeakMap`, preserves order-independent queries and edit/restore parity against fresh preparation (`AutoMovieKinematicsLinkTravel.test.ts`, previously passed), and requires zero playback solves.

- satisfied: true
