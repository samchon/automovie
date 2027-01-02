# src/services/AutoMovieKinematicsLinkTravel.ts#AutoMovieKinematicsLinkTravel.IPlaces.place

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IPlaces.place` is the callback returned by `prepareTravel` (`src/internal/staged-motion/prepareTravel.ts`) through `preparePlacing`, which writes frame placements for the prepared links at a requested second and side using `placeLinks`/`placeBody`. It reads only timing curves and rig structure through Geometry, is generic over rigs/motions, and performs no gravity, mass, equilibrium or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: The callback writes only the prepared link subset in one pass over the prepared order; absent or omitted links are never visited.
- Direct calculation: Each link frame is composed directly by `placeBody` from its curve, holder and coordinates at `second`/`side`, with no solve.
- Solving: No coordinate or target is solved; no dynamics simulation or physics fallback is used.
- Decomposition: Bodies are ordered carrier-before-child during preparation, and `placeLinks` composes each body's link chain only once per call.
- Bounds: Intervals are clipped and tracked with curve-cut times; out-of-range intervals are reported during preparation, not hidden by the callback.
- Simplification: `preparePlacing` reuses scratch buffers and per-carrier placement maps across calls of one preparation without repeated allocation.
- Approximation: The callback evaluates prepared cubic/constant pieces exactly at the requested side; no between-sample interpolation error is introduced.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The callback belongs to one explicit `prepareTrail` preparation: it caches scratch arrays and carrier maps only inside the returned function and never retains results between calls. Changing the movement or interval requires a new preparation function; within one preparation, `placed` maps are cleared after each call, so forward/reverse/arbitrary seeks give the same placement.

- satisfied: true

# src/services/AutoMovieKinematicsLinkTravel.ts#AutoMovieKinematicsLinkTravel.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` delegates to `prepareTravel` (`src/internal/staged-motion/prepareTravel.ts`), which indexes body curves, carriers, cut times and leap bounds and exposes the `ITravel` callbacks expected by Physics clearance proofs. It is generic over motions/rigs, imports only public Geometry/Physics/Interface roots, and computes no gravity, mass, inertia, equilibrium or simulation; it only prepares kinematic curve evaluation and bounds for explicitly requested clearance proofs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only requested bodies, their carrier chains and the queried interval are indexed; a body whose way is unknown or whose holder changes is excluded with an error and its dependents are omitted.
- Direct calculation: Curve pieces, knots, jumps and frame placements are read directly from prepared cubics through `trackCurve`, `placeBody`, `varyLinks` and `bendLinks`.
- Solving: No free coordinate is solved; no dynamics simulation or physics fallback is run (clearance proof is a separate explicitly requested Physics call).
- Decomposition: Bodies are ordered by carrier chains (`found`, `order`), and each link's offsets are numbered once; bounds are derived per body/link from its own curves.
- Bounds: `varyLinks` and `bendLinks` bound link motion between seconds from the curve coefficients and stated side behavior; knots/jumps mark every discontinuity so intervals without jumps can be bounded.
- Simplification: Curve knots are shared in a `grids` map, scratch buffers are reused by `preparePlacing`, and only links in the requested closure are swept when `askedLinks` is given.
- Approximation: Curve pieces are evaluated exactly; between-second bounds are proven by derivative/coefficient bounds and exposed as `vary`/`bend`, with no unproved linear interpolation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepare` builds all curves, placements and bounds once in a single call and returns a reader whose callbacks are pure functions of its arguments; it holds no global cache. Callers reuse the returned `place`/`vary`/`bend` across all queries of an explicitly requested clearance proof instead of re-preparing per sample.

- satisfied: true
