# src/services/AutoMovieKinematicsStagedSampling.ts#AutoMovieKinematicsStagedSampling.prepareNearestSolid

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareNearestSolid` returns the Geometry/Interface reader from `nearestSolid` (`src/internal/staged-motion/nearestSolid.ts`), which finds the nearest solid and point distance on a staged sample. It is a generic geometric query over rig solids with no mass, gravity, equilibrium, or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Preparation reads only the rig's solids and links once; querying examines sample frames and candidate solids, with no excluded physics work.
- Direct calculation: `nearestSolid` directly transforms and measures candidate solids against the point and chooses the least distance.
- Solving: No pose coordinate or target is solved.
- Decomposition: Solids are grouped by link via prepared rig data; each sample query is independent.
- Bounds: Distance is Euclidean and returns the nearest or `null` when no solid exists; no tolerance is applied.
- Simplification: `prepareNearestSolid` reuses its prepared solid list across sample queries instead of rebuilding.
- Approximation: Distances are exact to the geometry shape evaluation; no fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepareNearestSolid` is an explicit reader preparation bound to one rig; the returned closure reuses prepared solids across samples and stores no global cache.

- satisfied: true

# src/services/AutoMovieKinematicsStagedSampling.ts#AutoMovieKinematicsStagedSampling.nearestLoosePoint

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`nearestLoosePoint` delegates to `nearestLoosePointModule.nearestLoosePoint` (`src/internal/staged-motion/nearestLoosePoint.ts`), finding the nearest point in a flat point array. It is a generic geometric scan with no mass, gravity, equilibrium, or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Returns null immediately for an undefined or empty part; otherwise one linear scan over point triples.
- Direct calculation: Euclidean squared distance is computed directly per point.
- Solving: No solve or simulation.
- Decomposition: Each point is independent; only the best index and distance are kept.
- Bounds: Exact arithmetic comparison of squared distances; no tolerance.
- Simplification: Single pass with running minimum, no temporary distance array.
- Approximation: Exact Euclidean distance chosen, no approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`nearestLoosePoint` is stateless and computes only from its point and query arguments.

- satisfied: true

# src/services/AutoMovieKinematicsStagedSampling.ts#AutoMovieKinematicsStagedSampling.linkFrame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`linkFrame` delegates to `linkFrameModule.linkFrame` (`src/internal/staged-motion/linkFrame.ts`), reading seven frame numbers for a link from a staged sample. It is a generic numeric reader with no mass, gravity, equilibrium, or simulation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Reads one link's seven numbers directly; no body loop and no excluded work.
- Direct calculation: Constructs position and quaternion from the frame offset in the sample array.
- Solving: No solve or simulation.
- Decomposition: One link entry per call.
- Bounds: Indices come from the sample; no tolerance.
- Simplification: O(1) array slice and object assembly.
- Approximation: Exact stored numbers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`linkFrame` is stateless and reuses the caller's sample array directly without copying or cache.

- satisfied: true

# src/services/AutoMovieKinematicsStagedSampling.ts#AutoMovieKinematicsStagedSampling.sidePlace

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`sidePlace` delegates to `sidePlaceModule.sidePlace` (`src/internal/staged-motion/sidePlace.ts`), evaluating a resolved frame side's world position from sampled links and loose points. It is a generic geometric frame reader using Interface and Geometry only and performs no mass, gravity, equilibrium, or simulation calculation; non-matter sides return null.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Fixed, loose, between, offset, and aimed sides are handled; body-absent or unsupported rules return null, and no excluded physics work runs.
- Direct calculation: Link transforms compose directly; loose sides take the weighted mean of supplied points; between sides take weighted mean recursively.
- Solving: No coordinate or target solve.
- Decomposition: Recursive derived sides (`of` members) are evaluated independently and combined by weights.
- Bounds: Unsupported derived rules and missing bodies return null; weights normalize by total without tolerance.
- Simplification: Uses direct transforms and points without constructing full motion states; aimed side delegates to its origin frame.
- Approximation: Exact supplied-frame arithmetic; no motion fitting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`sidePlace` is stateless and reads the caller's sample and motion directly; it has no cache and is reused by surface-rolling and touch preparation.

- satisfied: true

# src/services/AutoMovieKinematicsStagedSampling.ts#AutoMovieKinematicsStagedSampling.sideVelocity

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`sideVelocity` delegates to `sideVelocityModule.sideVelocity` (`src/internal/staged-motion/sideVelocity.ts`), giving world velocity of matter at a frame side from sample link and point velocities. It is generic geometric kinematics and performs no mass, gravity, equilibrium, or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only the requested side and point are evaluated; absent, rate-less, or non-matter sides return null, and no excluded work runs.
- Direct calculation: Fixed, loose, projected, and between sides are derived directly from sample velocities and point velocity.
- Solving: No coordinate or target solve.
- Decomposition: Projected sides search candidate bodies via the supplied `search` reader; between sides recursively combine member velocities by weight.
- Bounds: Nearest solid search picks least distance; no tolerance is changed.
- Simplification: Caller can pass a shared `SolidSearch` to avoid rebuilding nearest-solid readers across points; projected search tracks best distance in one pass.
- Approximation: Exact supplied velocity transforms; no interpolation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`sideVelocity` is stateless per call; its optional `search` factory lets callers reuse one solid reader across queries, while no state is hidden inside Kinematics.

- satisfied: true

# src/services/AutoMovieKinematicsStagedSampling.ts#AutoMovieKinematicsStagedSampling.pointVelocity

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`pointVelocity` delegates to `pointVelocityModule.pointVelocity` (`src/internal/staged-motion/pointVelocity.ts`), computing world velocity of a point rigidly attached to a sampled link. It uses Geometry vector and quaternion operations and has no mass, gravity, equilibrium, or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: One link and point are evaluated; a sample without velocities returns null immediately.
- Direct calculation: Linear velocity plus angular cross offset is computed directly from stored frame and velocity values.
- Solving: No solve or simulation.
- Decomposition: One rigid-link velocity composition per call.
- Bounds: No tolerance or validation beyond sample presence; exact vector arithmetic.
- Simplification: Direct formula with no frame allocation beyond the result vector.
- Approximation: Exact rigid-body point velocity.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`pointVelocity` is stateless and reads the caller's sample directly; its formula is shared by side and frame velocity readers.

- satisfied: true

# src/services/AutoMovieKinematicsStagedSampling.ts#AutoMovieKinematicsStagedSampling.bodySpeed

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`bodySpeed` delegates to `bodySpeedModule.bodySpeed` (`src/internal/staged-motion/bodySpeed.ts`), which computes pure kinematic RMS linear speed `sqrt((1 / N) * sum(|v_i|^2))` over the rig's sampled link linear velocities. It is generic over all rigs and actions and performs zero link mass, centre-of-mass, inertia, gravity, or dynamics calculation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Returns `null` immediately when `sample.velocities` is absent or `rig.links.length === 0`; otherwise executes one linear pass over `rig.links.length` link linear velocities with zero mass, inertia, or excluded physics work.
- Direct calculation: Sums squared linear velocity magnitudes `vx*vx + vy*vy + vz*vz` directly from `sample.velocities` and takes `Math.sqrt(sumSq / count)`.
- Solving: No iterative solve, zero dynamics starts, and zero weighing.
- Decomposition: Each link's squared linear speed contributes independently in one O(L) accumulation.
- Bounds: Exact Euclidean RMS over link linear speeds; no tolerance applied.
- Simplification: Single scalar accumulator with zero per-link object or map allocations.
- Approximation: Exact RMS linear speed of sampled link origins; no fitting or physical approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`bodySpeed` is completely stateless per call, reads the caller's prepared sample array directly with zero allocations, and keeps no cache.

- satisfied: true

# src/services/AutoMovieKinematicsStagedSampling.ts#AutoMovieKinematicsStagedSampling.isBodyStillOn

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`isBodyStillOn` delegates to `isBodyStillOnModule.isBodyStillOn` (`src/internal/staged-motion/isBodyStillOn.ts`), proving a staged body stays still over `[start,end]` from its curves, placements, parted links, opened joints, and coordinates. It is a generic geometric motion check with no mass, gravity, equilibrium, or simulation work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: The check quickly accepts or rejects based on body structure and only inspects curves relevant to stillness; no physics work runs.
- Direct calculation: It reads curves and values directly with Geometry cubic constants and rates to prove zero motion.
- Solving: No solve or simulation; pure polynomial constancy proof.
- Decomposition: Body placements, loose states, parted links, opened joints, and coordinate curves are checked independently.
- Bounds: Stillness is exact via constant coefficient and zero rate checks, not sampled tolerance; any moving or undefined element returns false.
- Simplification: Constant shortcuts avoid sampling; early returns stop at the first moving element.
- Approximation: Exact curve constancy tests; no interpolation error.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`isBodyStillOn` is stateless and reuses Geometry cubic constant checks; it prepares no curves and retains no cache.

- satisfied: true
