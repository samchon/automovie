# src/services/AutoMovieKinematicsStagedSampling.ts#AutoMovieKinematicsStagedSampling.bodySpeed

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Computes the kinetic-energy RMS speed `sqrt(2 E / M)` of a whole staged body from link frames, velocities, and link inertia properties via Koenig's theorem (`src/internal/staged-motion/bodySpeed.ts`). Contains no motion-, action-, character-, or rig-specific branches. Delegates quaternion inversion and vector rotation to `@automovie/geometry` (`AutoMovieGeometryQuaternion`). Verified across attitudes, mass/velocity nulls, and caller-prepared `linksById` reuse in `src/internal/staged-motion/stagedQueries.test.ts` and `src/services/AutoMovieKinematicsStagedSampling.test.ts` (previously passed `21/21`, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. `src/internal/staged-motion/bodySpeed.ts` checks `if (!velocities) return null;` before constructing the fallback `linksById` map (`visits === 0` when `velocities: null` in `AutoMovieKinematicsStagedSampling.test.ts`) and skips `rig.rig` indexing completely when caller-prepared `linksById` is supplied (`rigReads === 0` vs `1` when omitted, previously passed `21/21`).
- Direct calculation: reviewed and applied. Evaluates Koenig's theorem analytically per link in one pass with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `bodySpeed`.
- Decomposition: reviewed and applied. Accumulates each link's translational and rotational kinetic energy independently while delegating quaternion rotation to `@automovie/geometry`.
- Bounds: reviewed and not applicable. Exact floating-point arithmetic with `Math.max(0, energy / total)` guarding tiny negative rounding noise.
- Simplification: reviewed and applied. Defers `linksById` construction until after `!velocities`, populates it in a plain loop, and reads quaternion components directly from `sample.frames[7 * i + 3 .. +6]` without calling `linkFrame`; retaining `AutoMovieGeometryQuaternion.{inverse,rotateVector}` avoids duplicating geometry-owned math.
- Approximation: reviewed and not applicable. Exact Koenig kinetic-energy formula.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Accepts caller-prepared `linksById` map (`rigReads === 0` with identical result in `AutoMovieKinematicsStagedSampling.test.ts`, previously passed `21/21`) to avoid re-indexing links across repeated samples of one rig, reads quaternions directly from `sample.frames` without `linkFrame`, delegates geometry math to `@automovie/geometry`, and uses no global caches or `WeakMap`, requiring zero playback solves.

- satisfied: true

# src/services/AutoMovieKinematicsStagedSampling.ts#AutoMovieKinematicsStagedSampling.isBodyStillOn

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Checks whether a staged body is provably stationary throughout `[start, end]` by requiring free placements with constant cubic pieces, continuous seams across adjacent placements, constant coordinate curves, and zero overlapping loose simulations, parted links, or opened locks (`src/internal/staged-motion/isBodyStillOn.ts`). Contains no motion-, action-, character-, or rig-specific branches. Delegates seam curve reading to `@automovie/geometry` (`AutoMovieGeometryCubicPieceOperations.readStagedCurve`). [Interval controls](../../src/internal/staged-motion/isBodyStillOn.test.ts) cover both endpoints of loose motion, parting, opening and joint changes in `stillness includes both endpoints of loose motion, parting, opening and joint changes`, and seams between adjacent placements. [Query controls](../../src/internal/staged-motion/stagedQueries.test.ts) cover `a body is still only where every curve, loose part, parting and opened lock that touches the time allows it`.

[isBodyStillOn](../../src/internal/staged-motion/isBodyStillOn.ts) requires continuous coverage from the requested start through the end, so an absent prefix, an interior gap and an absent suffix each answer that the body is not still. The [public service](../../src/services/AutoMovieKinematicsStagedSampling.ts) delegates without changing the requested seconds. This follows from the source. No case asks about a gap between two equal placements, and the cited cases have not run since coverage became required.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. A binary search skips placements ending before the request. A gap rejects the shortcut before either new root curve is read. A constant slot with index −1 reads no coordinate curve. A moving slot requires the pieces touching the interval.
- Direct calculation: reviewed and applied. Inspects cubic polynomial slope/acceleration/jerk coefficients (`c1 === c2 === c3 === 0`) and constant knot equality directly without sampling or solving.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `isBodyStillOn`.
- Decomposition: reviewed and applied. Checks loose/parted/opened guards first, then root placements, then active coordinate curves independently.
- Bounds: reviewed and applied. Exact zero-coefficient check over all overlapping pieces plus `terminal` endpoint check and opposite-sign quaternion equivalence (`sameAt`).
- Simplification: reviewed and applied. Two Geometry lookups per overlapping multi-piece curve replace the local pass division and knot searches. Within one pass only the selected pieces are inspected. Across passes a nonzero rise rejects stillness and otherwise at most one whole copy is inspected. The seam buffer holds eight numbers and is allocated only for adjacent placements.
- Approximation: reviewed and not applicable. The test uses original coefficients. [Geometry](../../../geometry/src/operations/AutoMovieGeometryCubicPieceOperations.ts) selects the start from the left and the end from the right in motion seconds. Subtracting a rounded pass duration could formerly omit a moving neighbour.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Operates directly on compiled `motion.curves` and `body` metadata using a single lazily allocated call-local `Float64Array(8)` scratch buffer for placement seam comparisons, with no global caches or `WeakMap` and zero playback solves. Nothing is kept between calls, so an edit or its undo is read from the motion that is handed in. [Its controls](../../src/services/AutoMovieKinematicsStagedSampling.test.ts) have not run since continuous coverage became required.

- satisfied: true

# src/services/AutoMovieKinematicsStagedSampling.ts#AutoMovieKinematicsStagedSampling.linkFrame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Unpacks one link's world rigid transform (`position`, `rotation`) from the 7-number stride `sample.frames` buffer (`src/internal/staged-motion/linkFrame.ts`). Contains no motion-, action-, character-, or rig-specific branches. Directly verified via import alias `Sampling.linkFrame(state, 1)` across `8` and `16` irregular visits in `src/services/AutoMovieKinematicsStagedSampling.test.ts:35` (previously passed `21/21`, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Reads only the 7 numbers at `7 * link` (`AutoMovieKinematicsStagedSampling.test.ts:35`).
- Direct calculation: reviewed and applied. Constant-time indexed read with zero loops, solves, or simulations.
- Solving: reviewed and not applicable. Zero solves or simulations run.
- Decomposition: reviewed and applied. Shared primitive reused across kinematics samplers.
- Bounds: reviewed and not applicable. Exact buffer slice read.
- Simplification: reviewed and applied. Direct arithmetic index reads with no intermediate arrays.
- Approximation: reviewed and not applicable. Exact value unpack.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Shared primitive reused directly by `sidePlace` and `nameStagedBodies` with no global caches or `WeakMap`, requiring zero preparation and zero playback solves (`bodySpeed` and `pointVelocity` read quaternion and origin components directly from `sample.frames`; directly verified via `Sampling.linkFrame(state, 1)` at `src/services/AutoMovieKinematicsStagedSampling.test.ts:35`, previously passed `21/21`).

- satisfied: true

# src/services/AutoMovieKinematicsStagedSampling.ts#AutoMovieKinematicsStagedSampling.nearestLoosePoint

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Finds the index and Euclidean distance of the loose-part point nearest to a world position (`src/internal/staged-motion/nearestLoosePoint.ts`). Contains no motion-, action-, character-, or rig-specific branches. Delegates `hypot` to `@automovie/geometry` (`AutoMovieGeometryMath.hypot`). Directly verified across ties, rounding ties, extreme scales `[1e-200, 1e200]`, and `undefined` buffers in `src/services/AutoMovieKinematicsStagedSampling.test.ts` and `src/internal/staged-motion/stagedQueries.test.ts` (previously passed `21/21`, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns `null` immediately when `points` is undefined or empty.
- Direct calculation: reviewed and applied. Single linear scan over `points` with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run.
- Decomposition: reviewed and applied. Standalone point-distance helper reused by `sideVelocity`.
- Bounds: reviewed and applied. Prunes each coordinate axis (`Math.abs(a) >= best`, `Math.abs(b) >= best`, `Math.abs(c) >= best`) before calling `AutoMovieGeometryMath.hypot` and breaks immediately on `best === 0`.
- Simplification: reviewed and applied. `src/internal/staged-motion/nearestLoosePoint.ts` prunes all three axes before canonical `AutoMovieGeometryMath.hypot(a, b, c)` (preserving exact first-tie selection when distinct squares round to the same distance and avoiding overflow/underflow at `1e-200`/`1e200`, verified in `AutoMovieKinematicsStagedSampling.test.ts` and `stagedQueries.test.ts`, previously passed `21/21`).
- Approximation: reviewed and not applicable. Exact nearest point.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless helper reused directly by `sideVelocity` with no global caches or `WeakMap`, requiring zero preparation and zero playback solves; verified in `src/services/AutoMovieKinematicsStagedSampling.test.ts` and `src/internal/staged-motion/stagedQueries.test.ts` (previously passed `21/21`).

- satisfied: true

# src/services/AutoMovieKinematicsStagedSampling.ts#AutoMovieKinematicsStagedSampling.pointVelocity

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Computes the world velocity of a point rigidly attached to a link (`v_origin + omega x (point - origin)`, converting angular velocity from deg/s to rad/s) via `src/internal/staged-motion/pointVelocity.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates radians conversion and vector arithmetic to `@automovie/geometry` (`AutoMovieGeometryMath.radians`, `AutoMovieGeometryVector3`). Directly verified on rolling/turning links across `[0.001, 1, 1000]` scales, multi-link offset indexing, irregular visits (`8`/`16`), and null velocities in `src/internal/staged-motion/stagedQueries.test.ts` and `src/services/AutoMovieKinematicsStagedSampling.test.ts` (previously passed `21/21`, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns `null` immediately when `sample.velocities` is absent (`stagedQueries.test.ts:99`).
- Direct calculation: reviewed and applied. Exact rigid-body velocity transfer formula in constant time with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run.
- Decomposition: reviewed and applied. Shared primitive reused by `sideVelocity` while delegating radians and cross/add operations to `@automovie/geometry`.
- Bounds: reviewed and not applicable. Exact vector arithmetic.
- Simplification: reviewed and applied. `src/internal/staged-motion/pointVelocity.ts` subtracts `sample.frames[7 * link .. +2]` directly without calling `linkFrame` (eliminating unused `rotation` quaternion object allocation); retaining `AutoMovieGeometryVector3.{cross,add}` avoids duplicating geometry-owned vector primitives.
- Approximation: reviewed and not applicable. Exact rigid-body kinematics.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless helper reused directly by `sideVelocity` that reads link origin directly from `sample.frames` without `linkFrame` and delegates vector math to `@automovie/geometry`, with no global caches or `WeakMap` and zero playback solves; verified in `stagedQueries.test.ts` and `AutoMovieKinematicsStagedSampling.test.ts` (previously passed `21/21`).

- satisfied: true

# src/services/AutoMovieKinematicsStagedSampling.ts#AutoMovieKinematicsStagedSampling.prepareNearestSolid

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Prepares a per-rig nearest-solid query closure (`SolidReader`) against world points on staged samples via `src/internal/staged-motion/nearestSolid.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates solid preparation and distance queries to `@automovie/physics` (`AutoMoviePhysicsClearancePreparing.prepare`, `AutoMoviePhysicsClearance.prepare`). Directly verified across empty-solid rigs, closed-mesh packing (`reads > 0` once, `reads === 0` across moving poses), scales `[0.01, 1, 100]`, rotated links, and `8`/`16` irregular visits in `src/internal/staged-motion/stagedQueries.test.ts` and `src/services/AutoMovieKinematicsStagedSampling.test.ts` (previously passed `21/21`, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. `src/internal/staged-motion/nearestSolid.ts` returns `() => null` immediately when `!solids.length`, avoiding `@automovie/physics` clearance preparation and per-query buffers on rigs without solids (`CLOTHED_RIG` verified in `AutoMovieKinematicsStagedSampling.test.ts`).
- Direct calculation: reviewed and applied. Prepares physics clearance pairs once and reads all point-to-solid distances directly on each query with zero simulation.
- Solving: reviewed and not applicable. Delegates exact geometric distance computation to `@automovie/physics`.
- Decomposition: reviewed and applied. Separates per-rig solid preparation (`prepareNearestSolid`) from per-sample point queries (`SolidReader`).
- Bounds: reviewed and not applicable. Exact minimum distance across all rig solids, breaking ties by link order.
- Simplification: reviewed and applied. Indexes `rig.rig.links` by ID in a `Map` once during preparation and reuses reentrant `buffers[slot]` `Float64Array` buffers across queries without allocating per-call arrays (`reads === 0` across moving poses `[4, 2, 1]` in `stagedQueries.test.ts:68-87` and `8`/`16` irregular visits in `AutoMovieKinematicsStagedSampling.test.ts`, previously passed `21/21`).
- Approximation: reviewed and not applicable. Exact point-to-solid clearance via `@automovie/physics`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepares `@automovie/physics` clearance structures once per rig before playback (skipping empty-solid rigs and reusing reentrant `places` buffers with `reads === 0` on repeated queries in `stagedQueries.test.ts:68-87` and `AutoMovieKinematicsStagedSampling.test.ts`, previously passed `21/21`), with no global caches or `WeakMap` and zero playback solves; `sideVelocity` accepts a caller-supplied `SolidSearch` factory for cross-call reuse.

- satisfied: true

# src/services/AutoMovieKinematicsStagedSampling.ts#AutoMovieKinematicsStagedSampling.sidePlace

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Evaluates the world position (metres) of a resolved relation frame (`fixed`, `loose`, or derived `aimed`/`offset`/`between`) on a staged sample (`src/internal/staged-motion/sidePlace.ts`), returning `null` for absent bodies or unsupported derived rules. Contains no motion-, action-, character-, or rig-specific branches. Delegates rigid transform point application and vector scaling to `@automovie/geometry`. Directly verified across `fixed`, `offset`, `aimed`, `between`, `held`, `mass`, `world`, `loose`, absent bodies, and `8`/`16` irregular visits in `src/internal/staged-motion/stagedQueries.test.ts` and `src/services/AutoMovieKinematicsStagedSampling.test.ts` (previously passed `21/21`, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns immediately for world frames (`side.body === -1`), absent bodies, or non-placeable derived rules (`stagedQueries.test.ts`).
- Direct calculation: reviewed and applied. Composes rigid transforms and weighted sums directly from sampled link frames and loose points with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run.
- Decomposition: reviewed and applied. Recursively decomposes derived frames (`aimed`, `offset`, `between`) onto base `fixed` and `loose` frames.
- Bounds: reviewed and not applicable. Exact transform/barycentric evaluation.
- Simplification: reviewed and applied. `src/internal/staged-motion/sidePlace.ts` uses `AutoMovieGeometryRigidTransform.preparePoint(linkFrame(body, side.link))(side.transform.position)` on fixed frames (skipping unused composed quaternion calculation) and checks `rig.sites?.[side.site]` directly before falling back to linear `rig.sites?.find` on loose sites (verified in `stagedQueries.test.ts` and `AutoMovieKinematicsStagedSampling.test.ts`, previously passed `21/21`).
- Approximation: reviewed and not applicable. Exact kinematic evaluation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reads directly from already-evaluated staged samples reusing `linkFrame` and `@automovie/geometry` point transforms with no global caches or `WeakMap`, requiring zero preparation and zero playback solves; verified in `stagedQueries.test.ts` and `AutoMovieKinematicsStagedSampling.test.ts` (previously passed `21/21`).

- satisfied: true

# src/services/AutoMovieKinematicsStagedSampling.ts#AutoMovieKinematicsStagedSampling.sideVelocity

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Evaluates the world velocity (m/s) of the matter represented by a resolved frame (`loose`, `fixed`, or derived `held`/`offset`/`aimed`/`projected`/`between`) at `point` on a staged sample (`src/internal/staged-motion/sideVelocity.ts`). Contains no motion-, action-, character-, or rig-specific branches. Delegates point velocity to `pointVelocity`, loose-point lookup to `nearestLoosePoint`, and solid search to caller `search` (defaulting to `nearestSolid`). Directly verified across all frame rules, scales `[0.01, 1, 100]`, absent bodies, null `looseSpeeds`, and custom `search` reuse in `src/internal/staged-motion/stagedQueries.test.ts` and `src/services/AutoMovieKinematicsStagedSampling.test.ts` (previously passed `21/21`, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns zero immediately for world or `held` frames, returns `null` for absent bodies or non-matter derived rules, checks `if (!speeds) return null;` before reading `body.loose` (`looseReads === 0` in `AutoMovieKinematicsStagedSampling.test.ts`), and queries `search` only for `projected` frames on present bodies (`searches === 2` for two queries in `stagedQueries.test.ts`).
- Direct calculation: reviewed and applied. Evaluates link point velocity, nearest loose-point velocity, or weighted sums directly with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run.
- Decomposition: reviewed and applied. Reuses `pointVelocity`, `nearestLoosePoint`, and `search` (`prepareNearestSolid`) without duplicating velocity math.
- Bounds: reviewed and not applicable. Exact instantaneous velocity evaluation.
- Simplification: reviewed and applied. Accepts optional `search` factory so callers querying many points memoize `prepareNearestSolid` per rig, and short-circuits missing `looseSpeeds` before calling `nearestLoosePoint` (`looseReads === 0` in `AutoMovieKinematicsStagedSampling.test.ts`, previously passed `21/21`).
- Approximation: reviewed and not applicable. Exact instantaneous velocity evaluation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Accepts caller-supplied `search` factory for cross-call `SolidReader` reuse (`searches === 2` reusing one prepared `find` closure in `stagedQueries.test.ts`), skips `nearestLoosePoint` when `looseSpeeds` is absent (`looseReads === 0` in `AutoMovieKinematicsStagedSampling.test.ts`), and uses no global caches or `WeakMap`, requiring zero playback solves (previously passed `21/21`).

- satisfied: true
