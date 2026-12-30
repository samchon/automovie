import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentGround,
  IAutoMovieEnvironmentRoomFace,
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieErrorBase,
  IAutoMovieGeometryError,
  IAutoMovieModelReader,
  IAutoMoviePartSpace,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieRouteError,
  IAutoMovieRouteManner,
  IAutoMovieRoutePlan,
  IAutoMovieSurface,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { environmentGround } from "../internal/environment-runtime/environmentGround";
import { environmentSight } from "../internal/environment-runtime/environmentSight";
import { evaluateWallRelease as evaluateWallReleaseInternal } from "../internal/environment-runtime/evaluateWallRelease";
import { installEnvironment } from "../internal/environment-runtime/installEnvironment";
import { joinEnvironmentLinks as joinEnvironmentLinksInternal } from "../internal/environment-runtime/joinEnvironmentLinks";
import { prepareJoinedEnvironmentLinks as prepareJoinedEnvironmentLinksInternal } from "../internal/environment-runtime/prepareJoinedEnvironmentLinks";
import { loadedDeckGround } from "../internal/environment-runtime/loadedDeckGround";
import { measureRoomAcoustics as measureRoomAcousticsInternal } from "../internal/environment-runtime/measureRoomAcoustics";
import { orderRidingPlaces as orderRidingPlacesInternal } from "../internal/environment-runtime/orderRidingPlaces";
import { planLinkRoute as planLinkRouteInternal } from "../internal/environment-runtime/planLinkRoute";
import { poseRidingPlaces as poseRidingPlacesInternal } from "../internal/environment-runtime/poseRidingPlaces";
import { prepareEnvironmentAir as prepareEnvironmentAirInternal } from "../internal/environment-runtime/prepareEnvironmentAir";
import { prepareHollowedMatter as prepareHollowedMatterInternal } from "../internal/environment-runtime/prepareHollowedMatter";
import { prepareLinkRouteGraph as prepareLinkRouteGraphInternal } from "../internal/environment-runtime/prepareLinkRouteGraph";
import { prepareOccurrenceIndex as prepareOccurrenceIndexInternal } from "../internal/environment-runtime/prepareOccurrenceIndex";
import { prepareRoomLocator as prepareRoomLocatorInternal } from "../internal/environment-runtime/prepareRoomLocator";
import { prepareWaterQuery as prepareWaterQueryInternal } from "../internal/environment-runtime/prepareWaterQuery";
import { reconcileTerrainBorders as reconcileTerrainBordersInternal } from "../internal/environment-runtime/reconcileTerrainBorders";
import { resolveEnvironmentCoupling as resolveEnvironmentCouplingInternal } from "../internal/environment-runtime/resolveEnvironmentCoupling";
import { resolveSpaceStations as resolveSpaceStationsInternal } from "../internal/environment-runtime/resolveSpaceStations";
import { roomOfPoint as roomOfPointInternal } from "../internal/environment-runtime/roomOfPoint";
import { routeJoinedSpaces as routeJoinedSpacesInternal } from "../internal/environment-runtime/routeJoinedSpaces";
import { bindPartSpaceQuantities as bindPartSpaceQuantitiesInternal } from "../internal/part-model/bindPartSpaceQuantities";
import { expandPartSpaceRepeat as expandPartSpaceRepeatInternal } from "../internal/part-model/expandPartSpaceRepeat";
import { digestPlainContent } from "../internal/plain-content/digestPlainContent";
import { askRoute } from "../internal/route-plan/askRoute";

/** Spatial compilation and retained environment queries. */
export namespace AutoMovieGeometryEnvironment {
  /**
   * Install the environment family in the owning compiler's registry, accepting optional registered content kinds (#8827).
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/environment-runtime/installEnvironment.ts` registers deterministic static environment layout, collision, ground, route, sight, and terrain services for any declared space hierarchy without subject-specific rules, delegating cross-request storage to the caller-supplied `IAutoMovieCompilerRegistry`. Unverified at HEAD: full engine CI run 52459461403 on `98ac3431c2c5` was red (3 Kinematics failures) and `src/internal/environment-runtime/environmentLights.ts`, `placedModelPath.ts`, and `scaleEnvironmentLight.ts` changed afterwards in `a1d017bdfc6` for #8814. Owner: Geometry implementation. Repair: verify on a green full engine CI run covering the #8814 edits.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/environment-runtime/installEnvironment.ts`. Tests: `src/internal/environment-runtime/installEnvironment.test.ts`, `src/internal/solid-travel/firstTouch.test.ts`. No full green engine CI covers HEAD (`a1d017bdfc6` unverified; run 52459461403 red).
   * - Demand, early exits, staging, shared results and proofs | used | `place` defers `mechanismMoves`, `collisionIndex`, and per-space `environmentGround` to first demand; `environment.elements` skips unchanged elements via `sameSnapshot`; `evaluateDeclaredSights` exits with zero rays when no sights are declared.
   * - Independent groups, cancellation and backpressure | inapplicable | Registry services execute single deterministic compilation requests synchronously under compiler scheduling.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Static layouts, transforms, and declared sights use closed-form geometry without simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | `display` rebuilds a `Map` and calls `copyPlainContent` on every read; `collisionWorld` filters `state.collisions` twice per call; `supports` linearly filters `state.patches` per call; `find` linearly scans `state.anchors` per call; `linkRoute` allocates a fresh `anchorPositions` map via `JSON.stringify` per call. Counterexample: N vs 2N calls to `anchor`/`supports`/`collisionWorld` on a retained place scan O(N) entries each time without indexed work-count guards. Owner: Geometry implementation. Repair: index anchors/patches/collisions lazily on `IPlace` and add N vs 2N work-count controls.
   * - Simplify inner calculations (algebra, recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, block solves, shared factors, stopping at tolerance) | inapplicable | Orchestrates sub-services whose own arithmetic is assessed on their respective operations.
   * - Bound approximation error and check final errors once | unresolved | `installEnvironment` forwards exact layout records and delegates approximate checks to sub-services, but no public `install` test proves combined error bounds after #8814 light/scale edits. Owner: Geometry implementation. Repair: verify under a full green engine CI run.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stores retained `IPlace` inside compiler-owned registry entries (`retainedSlot` Symbol on snapshot, no module cache or `WeakMap`); `sameSnapshot` compares structural/appearance/frame keys.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | No public `AutoMovieGeometryEnvironment.install` work-count test measures copies/allocations/retained bytes across cold compile, repeated reads, appearance/mass/geometry edits, and release. Owner: Geometry implementation. Repair: add public work-count guards and run green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * `IPlace` prepares `collisionIndex`, `mechanismMoves`, and per-space `environmentGround` once per retained `environment.layout` and `environment.elements` retains unaffected element snapshots via `sameSnapshot` across local edits without module caches or `WeakMap`. Unproven through public `install` tests that appearance-only or mass-only edits preserve prepared `collisionIndex`, `groundOf`, and `moves` with zero rebuilds and exact revert parity on a green CI run. Owner: Geometry implementation. Repair: add public edit-and-revert reuse proofs on `AutoMovieGeometryEnvironment.install`.
   *
   * - satisfied: false
   */
  export function install(
    ...args: Parameters<typeof installEnvironment>
  ): ReturnType<typeof installEnvironment> {
    return installEnvironment(...args);
  }

  /**
   * Evaluate demanded visibility relations through portal-clipped openings.
   * Performs zero visibility work when `demands` is empty.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/environment-runtime/environmentSight.ts` computes static portal-clipped visibility bounds and primary occluders for any declared space layer, openings, and box/sphere obstacles without subject-specific rules, returning immediately when `demands` is empty. Full engine CI run 52459461403 on `98ac3431c2c5` was red overall (3 Kinematics failures), so no green run certifies this unit. Owner: Geometry implementation. Repair: resolve unresolved optimization and verification gaps below and confirm on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/environment-runtime/environmentSight.ts`. Tests: `src/internal/environment-runtime/environmentSight.test.ts` (calls `AutoMovieGeometryEnvironment.evaluateSights`).
   * - Demand, early exits | used | Returns `[]` immediately when `demands.length === 0`; skips inactive `demand.states`; exits with `raysCast: 0` when `sightCone.reachCones` or `boxIntersectsAnyCone` proves zero visibility.
   * - Staging, independent groups, shared results and proofs | unresolved | `locateSpace` linearly scans all leaf spaces per demand; `sightCone.reachCones` recomputes portal cones per demand even when multiple demands share the same eye and source space; `findClosedOpeningBlocker` allocates a fresh `Map` over `layer.boundaries` and linearly `.find`s `layer.openings`. Owner: Geometry implementation. Repair: share eye/source cone reach and boundary lookup maps across demands within a call.
   * - Cancellation and backpressure | inapplicable | Single synchronous visibility query per call.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Uses closed-form portal-cone clipping, ray-box/ray-sphere intersection, and 5-plane sight-pyramid separating-plane certificates with no simulation.
   * - Pruning, active traversal, copy avoidance, packing, repetition, shared topology, selective detail, flat expressions, stable order | unresolved | Candidate obstacles are filtered once by `queryBounds` and reachable rooms, but inside the `gridSize * gridSize` (default 256) cell loop every ray, every 4-corner block check (`cellProvenBlockedBySingleObstacle`), and every pyramid-clear check (`cellPyramidClearOfObstacles`) linearly scans all `preparedCandidates` with no spatial BVH (`collisionIndex`), and `cellPyramidClearOfObstacles` calls `rigidInverse(obs.frame)` and `preparePoint(inv)` inside the cell loop per box obstacle instead of once in `prepareObstacle`. Counterexample: with N vs 2N obstacles overlapping `queryBounds`, obstacle tests grow O(cells * N) and recompute box inverse frames up to `gridSize^2` times per obstacle. Owner: Geometry implementation. Repair: precompute inverse box transforms once in `prepareObstacle`, index candidate obstacles with `collisionIndex`, and add N vs 2N obstacle-read work-count guards.
   * - Simplify inner calculations (algebra, shared factors, bounded search, feasible ranges, stopping at tolerance) | unresolved | `cellPyramidClearOfObstacles` rebuilds 5 normalized pyramid planes (`hypotBinary64` x5) and `cellProvenBlockedBySingleObstacle` rebuilds 4 normalized corner rays per cell even though adjacent grid cells share corners and edges; unscaled `1e-12` plane-length guard is hardcoded. Recurrences, analytic derivatives, root isolation, linear programming, block solves | inapplicable | No iterative solver or linear system is used.
   * - Bound approximation error and check final errors once | unresolved | Conservative `[min, max]` share bounds come from algebraic cell proofs, but stratified center-ray `share` uses a fixed `gridSize` without adaptive subdivision of undecided cells or an explicit spatial-error bound on `share`, and `1e-12` is not derived from scene extent. Owner: Geometry implementation. Repair: document or scale degeneracy bounds and verify undecided-cell bounds against independent controls.
   * - Reuse (shared primitives, indexes, prepared readers, invalidation, release, no global caches) | unresolved | Stateless (no module cache or `WeakMap`), but no prepared sight-query reader exists for repeated calls on one static `layer`/`obstacles` set; `collectLeafSpaces`, `closedOpaque`, and `prepareObstacle` rebuild every call. Owner: Geometry implementation. Repair: expose or share prepared obstacle/layer structures where repeated queries occur.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | Existing tests count `onRayCast`/`onOpeningVisited` on empty/closed cases, but lack N vs 2N obstacle-visit, inverse-frame, allocation, and unoptimized-control bounds. Instancing and GPU | inapplicable | CPU static query. Owner: Geometry implementation. Repair: add N vs 2N work-count guards against an unindexed control.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless across requests with no module cache or `WeakMap`, but prepares no reusable spatial index across calls; every call rebuilds `collectLeafSpaces`, `closedOpaque`, `prepareObstacle`, and per-demand `reachCones`, and no test verifies survival or selective invalidation across appearance, geometry, or mass edits. Owner: Geometry implementation. Repair: reuse prepared obstacle/layer indices for repeated sight evaluations and verify invariance under appearance/mass edits.
   *
   * - satisfied: false
   */
  export function evaluateSights(
    props: environmentSight.IProps,
  ): readonly environmentSight.IAnswer[] {
    return environmentSight(props);
  }

  /**
   * Check a piecewise-linear camera path against a backdrop's minimum viewing
   * distance using exact analytical segment-to-AABB distance intervals.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/environment-runtime/environmentSight.ts` (`environmentSight.checkBackdropDistance`) evaluates exact piecewise-linear segment-to-AABB distance breaches for any world AABB and sample sequence without subject-specific rules. Unverified on a green full engine CI run (run 52459461403 on `98ac3431c2c5` was red overall due to 3 Kinematics failures). Owner: Geometry implementation. Repair: fix numeric scaling gaps below and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/environment-runtime/environmentSight.ts` (`checkBackdropDistance`, `analyzeSegmentToBounds`). Tests: `src/internal/environment-runtime/environmentSight.test.ts` (calls `AutoMovieGeometryEnvironment.checkBackdropDistance`).
   * - Demand, early exits, staging | used | Empty `samples` exits immediately with `ok: true`, single sample computes one `pointToBoundsDistance` without quadratic setup; each segment splits only at at most 6 axis-plane crossings.
   * - Independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Pure sequential scan of ordered path segments.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Analytically solves the exact quadratic `q2*u^2 + q1*u + (q0 - rSq) < 0` on each affine subinterval without sampling or simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | Allocates `breaks` and `axes` tuple arrays per segment and skips no segment whose segment AABB is already farther than `minimumViewingDistance` from `bounds` (though `globalMin` still requires distance per segment, skipping breach quadratic root setup when AABB lower bound >= `minimumViewingDistance` would avoid subinterval root work). Stable chronological order preserved. Owner: Geometry implementation. Repair: evaluate scalar stack variables and cheap AABB breach-skip where `minimumDistance` permits, with N vs 2N segment work counts.
   * - Simplify inner calculations (algebra, root isolation, stopping at tolerance) | unresolved | `analyzeSegmentToBounds` uses raw unscaled squares `c1*c1`, `c0*c0`, `rSq = minimumViewingDistance * minimumViewingDistance`, `q1*q1 - 4*q2*(q0 - rSq)`, and hardcoded unscaled thresholds `1e-15` and `1e-18`. Counterexample: coordinates or `minimumViewingDistance` near `1e200` overflow `rSq` and `q0` to `Infinity`, while sub-`1e-9` displacements trigger `q2 <= 1e-18` and drop the quadratic branch. Recurrences, analytic derivatives, feasible ranges, bounded search, linear programming, block solves, shared factors | inapplicable | Closed-form degree-2 formula per subinterval. Owner: Geometry implementation. Repair: scale by a power of two before squaring and derive degeneracy guards from input scale.
   * - Bound approximation error and check final errors once | unresolved | Closed-form algebraic evaluation needs no approximation fit, but breach merging uses `weldDistance(1 + |start| + |end|)` without an independent boundary test just below, at, and above `minimumViewingDistance` and at extreme binary64 scales. Owner: Geometry implementation. Repair: add boundary and extreme-scale tests.
   * - Reuse (shared primitives, indexes, prepared readers, invalidation, release, no global caches) | used | Stateless per call, no module cache or `WeakMap`, no retained state to release.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | No work-count guard measures N vs 2N segment evaluations or allocations against an unoptimized sampled control. Instancing and GPU | inapplicable | CPU analytical check. Owner: Geometry implementation. Repair: add N vs 2N work-count and sampled-control comparison tests.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless analytical check holding no prepared spatial query across calls and no module cache or `WeakMap`; unaffected by appearance or mass edits and recomputes directly when bounds or path samples change. No public test verifies invariance under unrelated appearance/mass changes or green CI. Owner: Geometry implementation. Repair: verify under green CI with explicit invariance check.
   *
   * - satisfied: false
   */
  export function checkBackdropDistance(
    props: Parameters<typeof environmentSight.checkBackdropDistance>[0],
  ): ReturnType<typeof environmentSight.checkBackdropDistance> {
    return environmentSight.checkBackdropDistance(props);
  }

  /**
   * Evaluate a space hierarchy's named quantities (`draw`, `values`, `bindings`, `seed`)
   * and bind expressions across `layout`, `places`, `openings`, `ways`, and `children`.
   * Pure and idempotent on already-bound spaces.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/part-model/bindPartSpaceQuantities.ts` evaluates deterministic quantities, uniform positive scales (#8814), and expression bindings across any `IAutoMoviePartSpace` hierarchy without subject-specific rules. Unverified at HEAD: `bindPartSpaceQuantities.ts` and `scalePartSpacePayload.ts` changed in `a1d017bdfc6` after engine CI run 52459461403 (`98ac3431c2c5`), and no public `AutoMovieGeometryEnvironment.bindPartSpaceQuantities` test exists in `packages/geometry` (only internal `src/internal/part-model/resolvePartSpace.test.ts`). Owner: Geometry implementation. Repair: add public export tests and verify on green engine CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/part-model/bindPartSpaceQuantities.ts`. Tests: `src/internal/part-model/resolvePartSpace.test.ts` (internal import only; no public `AutoMovieGeometryEnvironment.bindPartSpaceQuantities` test).
   * - Demand, early exits, staging, shared results and proofs | used | Fast path returns the original `IAutoMoviePartSpace` unchanged when neither the space nor its children carry quantities, draws, or scale; `ownMeasures` memoizes repeated expression objects within each space; `bindRepeatedChild` binds the shared template space once for uniform repeats.
   * - Independent groups, cancellation and backpressure | inapplicable | Deterministic synchronous tree binding pass.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Evaluates closed-form arithmetic expressions and delegates constrained draws to `drawModel` without simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | `spaceTreeHasQuantitiesOrScale` and `spaceTreeHasQuantities` recursively walk the full child subtree at each parent level without memoization per space object in the call. Counterexample: a deep chain of depth D with no quantities causes O(D^2) subtree visits across levels. Also `JSON.stringify(spacePath)` allocates path keys per space even when callers do not read `scopes`/`scales`. Owner: Geometry implementation. Repair: memoize subtree-predicate flags in a call-local `Map<IAutoMoviePartSpace, boolean>` and add N vs 2N depth work-count guards.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | Delegates numeric draws and arithmetic to `drawModel` and `modelArithmetic`, which have open #8242 / G4–G6 precision and rounding-bound items; no independent error-bound proof covers composed uniform scaling (`scalePartSpacePayload`) across nested spaces at extreme scales. Owner: Geometry implementation. Repair: close #8242 derived limits and verify nested scale bounds on green CI.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | unresolved | No module cache or `WeakMap`, and `pureScaleCache` returns caller-owned maps for `options.previous`; however `options.previous` is a cache passed as a parameter keyed by object identity `(rawSpace, scale)` without verifying caller-side immutability or proving zero rebuilds and exact revert parity on public tests. Owner: Geometry implementation. Repair: verify `options.previous` contract against reuse rules (`reuse.md`) and test edit/revert isolation publicly.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | No public work-count guard proves O(N) visits across deep trees, repeated binds, or `pureScaleCache` retention bounds. Instancing and GPU | inapplicable | CPU declaration binding. Owner: Geometry implementation. Repair: add public N vs 2N work-count and retention guards.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Returns a pure bound space plus `pureScaleCache` (`Map<IAutoMoviePartSpace, Map<number, IAutoMoviePartSpace>>`) that `options.previous` can feed to a subsequent bind for unchanged pure-scale subtrees, with no module cache or `WeakMap`. Unproven publicly whether appearance-only or mass-only edits skip rebinding and whether passing `options.previous` satisfies compiler-session ownership rules (`reuse.md`) with bounded retention and clean revert. Owner: Geometry implementation. Repair: align ownership of `pureScaleCache` with `reuse.md` and add public edit/revert tests.
   *
   * - satisfied: false
   */
  export function bindPartSpaceQuantities(
    space: Parameters<typeof bindPartSpaceQuantitiesInternal>[0],
    options?: Parameters<typeof bindPartSpaceQuantitiesInternal>[1],
  ): ReturnType<typeof bindPartSpaceQuantitiesInternal> {
    return bindPartSpaceQuantitiesInternal(space, options);
  }

  /**
   * Enumerate the surviving ordered member keys of a repeated child space (`IChildRepeat`),
   * applying F24 count validation and `floor(length / spacing)` span sizing.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/part-model/expandPartSpaceRepeat.ts` enumerates ordered member keys and F24 validation findings for any repeated child space without subject-specific rules. No public `AutoMovieGeometryEnvironment.expandPartSpaceRepeat` test exists in `packages/geometry`, and engine CI run 52459461403 was red overall. Owner: Geometry implementation. Repair: add public tests covering keys, count, span, and invalid inputs on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/part-model/expandPartSpaceRepeat.ts`. Tests: exercised indirectly via `src/internal/part-model/resolvePartSpace.test.ts`; zero direct public `AutoMovieGeometryEnvironment.expandPartSpaceRepeat` unit tests.
   * - Demand, early exits, staging | used | Returns immediately on invalid count or span with `keys: []` and exact ordered findings.
   * - Independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Single-pass O(count) enumeration of one repeat descriptor.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Direct O(1) count computation and linear key emission with no search or simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | used | Preserves declared key order and deduplicates literal keys with one call-local `Set`.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | `Math.floor(len / spacing)` at line 117 uses raw binary64 division without bounded residual checking (#8242). Counterexample: `span: { length: 0.3, spacing: 0.1 }` computes `0.3 / 0.1 = 2.9999999999999996`, flooring to `2` instead of `3`. Owner: Geometry implementation. Repair: decide near-integer span quotients by bounded residual of `count * spacing - length` as specified in #8242 and test `0.3 / 0.1`, `1.1 / 0.1`, and `0.14 / 0.01`.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stateless pure function, no module cache or `WeakMap`, call-local `Set` discarded on return.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | No public N vs 2N work-count or allocation guard exists (and large `count` up to `0xffffffff` has no bounded-memory guard before allocating `keys` strings). Instancing and GPU | inapplicable | CPU key enumeration. Owner: Geometry implementation. Repair: add public boundary and N vs 2N work/memory tests.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless pure enumeration with no prepared spatial query and no module cache or `WeakMap`; unaffected by appearance or mass edits and recomputes only when `repeat` inputs change. Missing public unit test and green CI verification. Owner: Geometry implementation. Repair: add public tests and verify on green CI.
   *
   * - satisfied: false
   */
  export function expandPartSpaceRepeat(
    repeat: IAutoMoviePartSpace.IChildRepeat,
    sourcePath: readonly (string | number)[] = [],
  ): {
    readonly keys: readonly string[];
    readonly errors: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];
  } {
    return expandPartSpaceRepeatInternal(repeat, sourcePath);
  }

  /**
   * Build walkable ground and route consumers from a neutral loaded deck spine
   * (ordered 3D world nodes such as a settled bridge deck) without importing any
   * physics solver. Preserves usable bays alongside indexed findings when any bay
   * is degenerate.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/environment/AutoMovieGeometryEnvironment.ts` (`prepareLoadedDeck`) and `src/internal/environment-runtime/loadedDeckGround.ts` build planar walkable patches, collision shapes, and ground/route readers from any neutral 3D polyline spine without physics imports or subject-specific rules. Domain check gap: `loadedDeckGround` rejects `!(width > 0)` and `!(run > 0)` (catching `NaN`/nonpositive), but accepts `width = Infinity`, non-finite `depth`, and non-finite node `y` coordinates without findings. Engine CI run 52459461403 was red overall. Owner: Geometry implementation. Repair: validate finiteness of `width`, `depth`, and all node coordinates, and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/environment/AutoMovieGeometryEnvironment.ts` (`prepareLoadedDeck`), `src/internal/environment-runtime/loadedDeckGround.ts`, `src/internal/environment-runtime/environmentGround.ts`, `src/internal/route-plan/askRoute.ts`. Tests: `src/internal/route-plan/loadedSurfaceRoute.test.ts` (calls `AutoMovieGeometryEnvironment.prepareLoadedDeck`).
   * - Demand, early exits, staging | used | Exits early with `value: null` when `width <= 0` or `nodes.length < 2`; prepares `environmentGround(patches, ...)` once before returning the reader.
   * - Independent groups, cancellation and backpressure | inapplicable | Single synchronous polyline-to-deck preparation.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Closed-form bay plane equations and rectangle offsets from consecutive spine nodes; no simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | `value.route` allocates `[...shapes, ...obstacles]` and calls `askRoute` from scratch on every call without reusing a prepared static deck obstacle index. Preserves bay declaration order. Owner: Geometry implementation. Repair: avoid copying `shapes` on every route query and reuse a prepared static ground index where repeated route queries occur.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | `originHeight = a.y - slopeX * a.x - slopeZ * a.z` in `loadedDeckGround.ts:95` suffers catastrophic cancellation at large world coordinates (`|a.x|, |a.z| >> 1`), shifting the reconstructed bay plane height relative to `a.y` without a scale-checked error bound. Recurrences, analytic derivatives, root isolation, linear programming, block solves | inapplicable | Closed-form plane per bay. Owner: Geometry implementation. Repair: store bay reference origin or verify plane height error at large coordinates (`2^27` m).
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | unresolved | Prepares `environmentGround` once per returned `ILoadedDeckReader` with no module cache or `WeakMap`, but `route` rebuilds route spatial structures per call and no edit-invalidation test exists. Owner: Geometry implementation. Repair: verify prepared ground reuse counts and evaluate prepared route scene reuse.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | No N vs 2N bay count or repeated-`ground`/`route` work-count guard against an unoptimized control exists in `loadedSurfaceRoute.test.ts`. Instancing and GPU | inapplicable | CPU deck query. Owner: Geometry implementation. Repair: add N vs 2N work-count guards.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Prepares `environmentGround` over the deck's patches once per `ILoadedDeckReader` instance with no module cache or `WeakMap`, surviving unrelated appearance/mass changes outside the spine; `route` does not prepare reusable route structures across repeated calls and no unit test proves zero rebuilds on repeated `ground` lookups or green CI. Owner: Geometry implementation. Repair: add repeated-read count proofs on `ILoadedDeckReader.ground` and `route`.
   *
   * - satisfied: false
   */
  export function prepareLoadedDeck(props: {
    readonly entryId: string;
    readonly spaceId: string;
    readonly width: number;
    readonly nodes: readonly IAutoMovieVector3[];
    readonly material?: IAutoMovieSurface["material"];
    readonly depth?: number;
  }): IAutoMovieResult<
    ILoadedDeckReader,
    IAutoMovieGeometryError,
    ILoadedDeckReader | null
  > {
    const built = loadedDeckGround({ ...props, digest: digestPlainContent });
    if (!built.success && built.value === null) {
      return { success: false, value: null, errors: built.errors };
    }
    const { patches, shapes } = built.value!;
    const sample = environmentGround(patches, new Set([props.spaceId]));
    const value: ILoadedDeckReader = {
      shapes,
      ground: (point) => sample(point),
      route: ({ obstacles, ...rest }) =>
        askRoute({
          ...rest,
          scene: obstacles && obstacles.length > 0 ? [...shapes, ...obstacles] : shapes,
        }),
    };
    return built.success
      ? { success: true, value }
      : { success: false, value, errors: built.errors };
  }

  /** Walkable ground and route consumers over a neutral loaded deck spine. */
  export interface ILoadedDeckReader {
    readonly shapes: readonly IAutoMovieEnvironmentCollisionShape[];
    /**
     * Sample the prepared deck ground surface at one world point.
     *
     * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
     *
     * Method of `ILoadedDeckReader` backed by `environmentGround` in `src/environment/AutoMovieGeometryEnvironment.ts:126` for any neutral loaded deck without subject-specific rules. Unverified on a green full engine CI run. Owner: Geometry implementation. Repair: verify on green CI.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
     *
     * Implementation: `prepareLoadedDeck` closure delegating to `src/internal/environment-runtime/environmentGround.ts`. Tests: `src/internal/route-plan/loadedSurfaceRoute.test.ts`.
     * - Demand, early exits, staging, shared results and proofs | used | Reads only the already-prepared `environmentGround` closure built by `prepareLoadedDeck`.
     * - Independent groups, cancellation and backpressure, declared motion, solving, simulation, simplify, approximation, final spatial errors | inapplicable | Interface method contract; accuracy inherits `loadedDeckGround` plane cancellation gap (see `prepareLoadedDeck`) and `environmentGround`.
     * - Reuse and count | unresolved | No work-count guard proves zero patch reconstruction across N vs 2N repeated `ground(point)` calls or measures bay lookup visits. Owner: Geometry implementation. Repair: add N vs 2N repeated `ground` work-count guards.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
     *
     * Reuses the `environmentGround` closure prepared once by `prepareLoadedDeck` with no global cache; survives unrelated appearance or mass edits, requires a fresh `prepareLoadedDeck` after spine geometry edits, and lacks an explicit zero-rebuild count proof on green CI. Owner: Geometry implementation. Repair: add repeated-lookup zero-rebuild test.
     *
     * - satisfied: false
     */
    readonly ground: (
      point: IAutoMovieEnvironmentGround.IPoint,
    ) => IAutoMovieEnvironmentGround | null;
    /**
     * Plan a route over the deck's prepared collision shapes plus optional obstacles.
     *
     * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
     *
     * Method of `ILoadedDeckReader` delegating to `src/internal/route-plan/askRoute.ts` for any loaded deck and obstacle set without subject-specific rules. Unverified on green CI. Owner: Geometry implementation. Repair: verify on green CI.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
     *
     * Implementation: `prepareLoadedDeck` closure (`src/environment/AutoMovieGeometryEnvironment.ts:127-131`) delegating to `askRoute`. Tests: `src/internal/route-plan/loadedSurfaceRoute.test.ts`.
     * - Demand, early exits, staging, independent groups, cancellation, declared motion, closed forms, solving, simulation, simplify, approximation, final errors | inapplicable | Thin wrapper forwarding to `askRoute` (see `prepareLoadedDeck` and `askRoute` assessments).
     * - Copy avoidance, reuse, count | unresolved | Copies `[...shapes, ...obstacles]` on every call with obstacles and re-runs `askRoute` without preparing the static deck shapes once; no N vs 2N work-count guard exists. Owner: Geometry implementation. Repair: avoid repeated `shapes` copying/re-indexing across repeated `route` calls and add work-count guards.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
     *
     * Reuses `shapes` array reference when `obstacles` is empty, but allocates a merged array and rebuilds `askRoute` spatial state on every call with obstacles; lacks zero-rebuild proof. Owner: Geometry implementation. Repair: prepare static deck collision structures once per `ILoadedDeckReader` and verify reuse.
     *
     * - satisfied: false
     */
    readonly route: (
      request: Omit<IAutoMovieRoutePlan.IProps, "scene"> & {
        readonly obstacles?: readonly IAutoMovieEnvironmentCollisionShape[];
      },
    ) => IAutoMovieResult<
      IAutoMovieRoutePlan.IRoute,
      IAutoMovieGeometryError | IAutoMovieRouteError,
      IAutoMovieRoutePlan.IRoute | null
    >;
  }

  /**
   * Prepare portal and support-partitioned outgoing link indices once for a route graph so
   * repeated `planLinkRoute` queries on an unchanged graph perform zero re-indexing.
   */
  export function prepareLinkRouteGraph(
    graph: IAutoMovieEnvironmentRouteGraph,
  ): IPreparedLinkRouteGraph {
    return prepareLinkRouteGraphInternal(graph);
  }

  /** Once-prepared link-route graph handle accepted by `planLinkRoute`. */
  export interface IPreparedLinkRouteGraph {
    readonly graph: IAutoMovieEnvironmentRouteGraph;
  }

  /** Certified lower and upper water depth bounds in metres across a section or time interval. */
  export interface IFluidDepthBounds {
    readonly lower: number;
    readonly upper: number;
  }

  /** Scalar or interval-bounded fluid depth reading for route admission. */
  export type FluidDepthReading = number | IFluidDepthBounds | null;

  /**
   * Route a body through a compiled environment route graph using its physical travel
   * manners (floor, holds, fluid, carrier, none) without opening non-floor links for
   * walking-only bodies.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/environment-runtime/planLinkRoute.ts` routes any body described by solid shapes and physical travel manners over any `IAutoMovieEnvironmentRouteGraph` without subject-specific rules. Unverified on a green full engine CI run (run 52459461403 on `98ac3431c2c5` was red overall). Owner: Geometry implementation. Repair: resolve findings below and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/environment-runtime/planLinkRoute.ts`. Tests: `src/internal/environment-runtime/environmentWay.test.ts` (calls `AutoMovieGeometryEnvironment.planLinkRoute`).
   * - Demand, early exits, staging | used | Exits immediately when start and goal overlap or endpoints are absent; partitions outgoing links by `firstNonFloorSupport` so walking-only bodies open zero non-floor links (`onLinkOpened`).
   * - Independent groups, cancellation and backpressure | inapplicable | Single-source shortest-path query on one graph.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Deterministic graph shortest-path search over physical support limits without dynamics simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | Four concrete costs in `planLinkRoute.ts`: (1) uses duplicate-push `createIndexMinHeap` instead of unique-key decrease-key (`#8070` pattern); (2) `runStrictSearch` and `diagnoseFailure` scan all same-space `peers` on every popped portal (O(K^2) clique per space with K portals) recomputing `distanceBetween` each time; (3) `diagnoseFailure` re-calls `evaluateLink` (including `resolveSite` and `fluidDepth` callbacks) on every link even if `runStrictSearch` already evaluated it; (4) `measureBody` constructs `prepareSeparationCore` on every call even for box/sphere shapes. Owner: Geometry implementation. Repair: memoize link evaluations within one call, use unique-key priority updates, avoid redundant same-space clique distance recomputation, and add N vs 2N guards.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | `diagnoseFailure` combines lexicographic `(excess, dist)` as `uExcess * 1e6 + nextDist` (lines 204, 219). Counterexample: a path with `excess = 0.0000005` m and `dist = 2` m yields key `2.5`, beating a strictly smaller `excess = 0` m path of length `3` m (`key = 3`), or any `nextDist >= 1e6` m corrupts the excess ordering. Also `weldDistance(1 + dims.width + dims.height)` loosens exact width/headroom/reach/depth comparisons without boundary tests at `limit +/- eps`. Recurrences, analytic derivatives, root isolation, linear programming, block solves, approximation fits | inapplicable | Discrete graph Dijkstra search. Owner: Geometry implementation. Repair: compare `(excess, dist)` lexicographically in the priority queue without scalar scaling `1e6` and verify exact limit boundaries.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | unresolved | Stateless (no module cache or `WeakMap`), but rebuilds `portalIndex`, `spacePortals`, `floorOutgoing`, `supportOutgoing`, and `allOutgoing` from scratch on every call with no prepared route-graph reader for repeated queries on one static graph. Owner: Geometry implementation. Repair: provide or share a prepared graph index when queried repeatedly.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | Tests verify zero non-floor `onLinkOpened` for walking bodies, but lack N vs 2N portal/link scaling, duplicate-push heap counts, and `diagnoseFailure` re-evaluation counts against an unoptimized control. Instancing and GPU | inapplicable | CPU graph search. Owner: Geometry implementation. Repair: add N vs 2N work-count guards.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless per call with no module cache or `WeakMap`; prepares no retained spatial or graph query across calls, so every invocation rebuilds portal and support-bucket adjacency maps even when graph geometry is unchanged. Owner: Geometry implementation. Repair: add a prepared link-route reader if repeated queries target one graph, and prove zero rebuilds on unchanged geometry.
   *
   * - satisfied: false
   */
  export function planLinkRoute(
    props: IPlanLinkRouteProps,
  ): IAutoMovieResult<ILinkRoute, ILinkRouteError, ILinkRoute | null> {
    return planLinkRouteInternal(props);
  }

  /** Request to route a body over an environment route graph by physical manner limits. */
  export interface IPlanLinkRouteProps {
    readonly graph: IAutoMovieEnvironmentRouteGraph;
    /** Optional once-prepared handle from `prepareLinkRouteGraph(graph)` to skip repeated indexing. */
    readonly prepared?: IPreparedLinkRouteGraph;
    readonly from: string;
    readonly to: string;
    readonly body: IAutoMovieRoutePlan.IBody;
    /**
     * Caller-supplied world position lookup for a placed part's contact site on `"holds"` sections.
     *
     * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
     *
     * Optional callback property on `IPlanLinkRouteProps` invoked only by `planLinkRoute` (`src/internal/environment-runtime/planLinkRoute.ts:251`) for `"holds"` sections with `section.sites`, keeping Geometry decoupled from caller scene stores and subject-specific logic. Unverified on green CI. Owner: Geometry implementation. Repair: verify under green CI with `planLinkRoute`.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
     *
     * Consumer: `planLinkRoute` (`src/internal/environment-runtime/planLinkRoute.ts`).
     * - Demand, early exits | unresolved | Skipped for floor-only bodies during `runStrictSearch`, but `diagnoseFailure` re-invokes `evaluateLink` and thus `resolveSite` across all outgoing links without reusing prior `runStrictSearch` results. Owner: Geometry implementation. Repair: memoize per-link site resolution within a `planLinkRoute` call and count callback invocations.
     * - Staging, independent groups, cancellation, declared motion, closed forms, solving, simulation, representation, simplify, approximation, final errors, reuse, instancing, GPU | inapplicable | Caller callback contract; evaluated through `planLinkRoute`.
     * - Count | unresolved | No work-count guard bounds `resolveSite` calls on failed/fallback routes. Owner: Geometry implementation. Repair: add callback count guard in `environmentWay.test.ts`.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
     *
     * Caller-supplied callback with no retained cache inside Geometry; `planLinkRoute` currently re-invokes it on `diagnoseFailure` instead of reusing call-local results. Owner: Geometry implementation. Repair: reuse call-local link evaluations within `planLinkRoute`.
     *
     * - satisfied: false
     */
    readonly resolveSite?: (ref: IAutoMovieRouteManner.ISiteRef) => IAutoMovieVector3 | null;
    /**
     * Caller-supplied fluid depth lookup (scalar or certified `[lower, upper]` interval) for a route section.
     *
     * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
     *
     * Optional callback property on `IPlanLinkRouteProps` invoked only by `planLinkRoute` (`src/internal/environment-runtime/planLinkRoute.ts:439`) when `maxAllowedDepth !== undefined`, decoupling route search from water storage without subject rules. Unverified on green CI. Owner: Geometry implementation. Repair: verify under green CI.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
     *
     * Consumer: `planLinkRoute` (`src/internal/environment-runtime/planLinkRoute.ts:439`).
     * - Demand, early exits | unresolved | Skipped when no `maxDepth`/`maxWaterDepth` limit applies, but called once per candidate manner inside `evaluateLink` AND re-called in `diagnoseFailure` for the same `(section, link)` instead of computing depth once per section. Owner: Geometry implementation. Repair: cache `fluidDepth(section, link)` per section within a `planLinkRoute` call and count calls.
     * - Staging, independent groups, cancellation, declared motion, closed forms, solving, simulation, representation, simplify, approximation, final errors, reuse, instancing, GPU | inapplicable | Caller callback contract; evaluated through `planLinkRoute`.
     * - Count | unresolved | No test counts `fluidDepth` invocations across multi-manner bodies and failure diagnosis. Owner: Geometry implementation. Repair: add callback count guard.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
     *
     * Caller-supplied callback with no Geometry cache; `planLinkRoute` re-calls it per candidate manner and during `diagnoseFailure` instead of once per visited section. Owner: Geometry implementation. Repair: reuse call-local section depth within `planLinkRoute`.
     *
     * - satisfied: false
     */
    readonly fluidDepth?: (
      section: IAutoMovieEnvironmentRouteGraph.ISection,
      link: IAutoMovieEnvironmentRouteGraph.ILink,
    ) => FluidDepthReading;
    /**
     * Optional observer notified whenever strict search inspects a route link.
     *
     * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
     *
     * Diagnostic observer callback on `IPlanLinkRouteProps` called in `src/internal/environment-runtime/planLinkRoute.ts:152` during `runStrictSearch` without altering routing semantics or holding subject rules. Unverified on green CI. Owner: Geometry implementation. Repair: verify under green CI.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
     *
     * Consumer: `planLinkRoute` (`src/internal/environment-runtime/planLinkRoute.ts:152`).
     * - Demand, early exits | used | Guarded by optional chaining (`onLinkOpened?.(link)`) and fires only for links opened by `runStrictSearch`.
     * - Staging, independent groups, cancellation, declared motion, closed forms, solving, simulation, representation, simplify, approximation, final errors, reuse, count, instancing, GPU | inapplicable | Pure observer hook verified through `planLinkRoute` work-count guards; no green CI covers `planLinkRoute`.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
     *
     * Stateless observer hook retaining no data across calls. Unverified on a green full engine CI run. Owner: Geometry implementation. Repair: verify with `planLinkRoute` on green CI.
     *
     * - satisfied: false
     */
    readonly onLinkOpened?: (link: IAutoMovieEnvironmentRouteGraph.ILink) => void;
  }

  /** One traversed link piece of a graph route, holding no pose and no time. */
  export interface ILinkRoutePiece {
    readonly connectorId: string;
    readonly from: string;
    readonly to: string;
    readonly length: number;
    readonly support: IAutoMovieRouteManner.Support;
    readonly manner?: string;
    readonly holds?: readonly IAutoMovieVector3[];
  }

  /** Solved route over graph links. */
  export interface ILinkRoute {
    readonly pieces: readonly ILinkRoutePiece[];
    readonly length: number;
  }

  /** Category of physical limit or missing capability that blocked a graph route. */
  export type LinkRouteErrorKind =
    | "missing-manner"
    | "headroom"
    | "width"
    | "slope"
    | "step"
    | "gap"
    | "turning"
    | "hold-reach"
    | "unsupported-span"
    | "depth"
    | "missing-site"
    /** No admissible path has a total length representable in binary64 metres. */
    | "length"
    | "disconnected";

  /** Physical limit or missing capability that blocked a graph route. */
  export interface ILinkRouteError extends IAutoMovieErrorBase<"route", LinkRouteErrorKind> {
    readonly connectorId: string | null;
    readonly support: IAutoMovieRouteManner.Support | null;
    readonly manner: string | null;
    readonly measured: number | null;
    readonly bound: number | null;
  }

  /** One unclosed side of an enclosed region, carrying its open width in metres. */
  export interface IRoomOpenSide {
    readonly id: string;
    readonly width: number;
    readonly outline?: readonly IAutoMovieVector3[];
  }

  /** Geometric room measures exported for acoustic decay consumers (#8812 / #8835). */
  export interface IRoomAcousticsSummary {
    readonly enclosed: boolean;
    readonly volumeCubicMeters: number;
    readonly surfaceSquareMeters: number;
    readonly faces: readonly IAutoMovieEnvironmentRoomFace[];
    readonly openSides: readonly IRoomOpenSide[];
  }

  /** Public region descriptor accepted by `roomOfPoint` (#8812 / #8835). */
  export interface IRoomRegionDescriptor {
    readonly spaceId: string;
    readonly path: readonly [string, ...string[]];
    readonly inside?: readonly [string, ...string[]] | null;
    readonly bounds: IAutoMovieWorldBounds;
    readonly faces: readonly IAutoMovieEnvironmentRoomFace[];
    readonly openSides?: readonly IRoomOpenSide[];
  }

  /**
   * Measure enclosed volume (m³) and total interior surface area (m²) from inward-facing
   * room or enclosed-region faces (#8812 / #8835).
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/environment-runtime/measureRoomAcoustics.ts` computes static Gauss polyhedron volume and interior surface area from any face list and open-side list without subject-specific rules or acoustic simulation. Unverified on green CI (run 52459461403 red overall). Owner: Geometry implementation. Repair: address tolerance/work gaps below and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/environment-runtime/measureRoomAcoustics.ts` -> `src/internal/environment-runtime/measureRegionVolume.ts`. Tests: `src/internal/environment-runtime/roomFaces.test.ts` (calls `AutoMovieGeometryEnvironment.measureRoomFacesVolume`).
   * - Demand, early exits | unresolved | Calls `measureRegionVolume(faces)` to compute both signed volume and surface area even when `openSides.length > 0` forces `enclosed = false` and `volumeCubicMeters = 0`, performing unused volume triple-products when only surface area is published. Owner: Geometry implementation. Repair: skip volume accumulation when `openSides.length > 0`.
   * - Staging, independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Single-pass static summation over one room's faces.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Exact closed-form divergence theorem (tetrahedron triple products) and triangle area sum; no simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | used | Single linear pass in declared face order with zero array copies.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | Hardcodes unscaled `measured.volumeCubicMeters > 1e-12` (`measureRoomAcoustics.ts:21`) with no scale derivation; a valid miniature enclosure of volume `1e-13 m^3` is misclassified as unenclosed and zeroed, and no overflow/extreme-scale or large-world-offset cancellation test exists for the divergence triple product. Recurrences, analytic derivatives, root isolation, linear programming, block solves, approximation fits | inapplicable | Exact algebraic face sum. Owner: Geometry implementation. Repair: shift faces by a reference vertex before computing triple products, derive enclosure threshold from scale, and add scale/offset controls.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stateless pure function with no module cache or `WeakMap`.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | No N vs 2N face-count or open-side skipped-volume work-count guard exists. Instancing and GPU | inapplicable | CPU geometric measure. Owner: Geometry implementation. Repair: add N vs 2N work-count guards.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless measurement function holding no prepared spatial query and no module cache or `WeakMap`; `prepareRoomLocator` caches its output per room across repeated acoustic lookups. Unaffected by appearance or mass edits; lacks public edit-invariance and green CI proof. Owner: Geometry implementation. Repair: verify under green CI.
   *
   * - satisfied: false
   */
  export function measureRoomFacesVolume(
    faces: readonly IAutoMovieEnvironmentRoomFace[],
    openSides: readonly IRoomOpenSide[] = [],
  ): IRoomAcousticsSummary {
    return measureRoomAcousticsInternal(faces, openSides);
  }

  /** Prepared room locator answering point-containment and room acoustics without recomputing geometry per probe (#8812 / #8835). */
  export interface IRoomLocator {
    /**
     * Query which prepared region contains a world point using the prepared BVH.
     *
     * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
     *
     * Prepared lookup method of `IRoomLocator` (`src/internal/environment-runtime/prepareRoomLocator.ts:86-94`) returning `{ spaceId, enclosed }` for any compiled region set without subject-specific rules. Unverified on green CI. Owner: Geometry implementation. Repair: resolve gaps below and verify on green CI.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
     *
     * Implementation: `src/internal/environment-runtime/prepareRoomLocator.ts:86-94` -> `collisionIndex` + `regionAtPoint`. Tests: `src/internal/environment-runtime/roomFaces.test.ts` (calls `AutoMovieGeometryEnvironment.prepareRoomLocator`).
     * - Demand, early exits, pruning, active traversal | used | Returns `null` immediately when `spatial === null` or BVH returns zero candidates; prunes distant regions via `collisionIndex` before calling `regionAtPoint`.
     * - Staging, independent groups, shared results and proofs, cancellation, declared motion, closed forms, solving, simulation, simplify, approximation | inapplicable | Lookup over prepared BVH; geometric containment belongs to `regionAtPoint`.
     * - Check final errors once | unresolved | Uses hardcoded unscaled `eps = 1e-9` for the AABB probe box (`prepareRoomLocator.ts:83`), which vanishes below binary64 ULP for `|point| > 2^23` m. Owner: Geometry implementation. Repair: use scale-aware outward rounding (`weldDistance` / ULP) and test far coordinates.
     * - Copy avoidance, reuse, count | unresolved | Allocates a new `{ min, max }` probe object on every `at(point)` call and no N vs 2N candidate-visit count guard distinguishes BVH lookup from linear scan on `IRoomLocator.at`. Instancing and GPU | inapplicable | CPU point query. Owner: Geometry implementation. Repair: add N vs 2N BVH visit-count guard against linear scan.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
     *
     * Reads the BVH and region records prepared once by `prepareRoomLocator` with zero recomputation across repeated calls and no global cache; survives appearance and mass edits and requires a fresh `prepareRoomLocator` after region geometry edits. Lacks N vs 2N visit-count and edit-invariance tests on green CI. Owner: Geometry implementation. Repair: add public reuse/invariance tests and verify on green CI.
     *
     * - satisfied: false
     */
    readonly at: (
      point: IAutoMovieVector3,
    ) => { readonly spaceId: string; readonly enclosed: boolean } | null;
    /**
     * Read precomputed enclosed volume, surface area, faces, and open sides for one prepared region id.
     *
     * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
     *
     * Prepared acoustic-measure reader on `IRoomLocator` (`src/internal/environment-runtime/prepareRoomLocator.ts:95-105`) serving any `spaceId` without subject-specific rules. Unverified on green CI. Owner: Geometry implementation. Repair: verify on green CI.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
     *
     * Implementation: `src/internal/environment-runtime/prepareRoomLocator.ts:95-105`. Tests: `src/internal/environment-runtime/roomFaces.test.ts`.
     * - Demand, early exits, reuse | used | O(1) `bySpaceId.get(spaceId)` lookup returning `null` for unknown ids with zero face traversal.
     * - Staging, independent groups, cancellation, declared motion, closed forms, solving, simulation, representation, simplify, approximation, final errors, instancing, GPU | inapplicable | Direct map read of values prepared in `prepareRoomLocator` (inherits `measureRegionVolume` accuracy caveats).
     * - Count | unresolved | Allocates a fresh summary object per call; no explicit O(1) N vs 2N lookup guard on green CI. Owner: Geometry implementation. Repair: verify under green CI and consider returning a frozen prebuilt summary record.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
     *
     * Serves precomputed region metrics directly from the `IRoomLocator` instance `Map` with zero face re-measurement and no module cache; survives appearance/mass edits and requires a fresh locator after room geometry edits. Unverified on green CI. Owner: Geometry implementation. Repair: verify on green CI.
     *
     * - satisfied: false
     */
    readonly measure: (spaceId: string) => IRoomAcousticsSummary | null;
  }

  /**
   * Prepare room bounds, volumes, surface areas and a spatial BVH once for repeated
   * acoustic and point-containment queries across N sound events (#8812 / #8835).
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/environment-runtime/prepareRoomLocator.ts` builds a static BVH and geometric room summary map for any region hierarchy without subject-specific rules. Unverified on green CI (run 52459461403 red overall). Owner: Geometry implementation. Repair: resolve eager-work and tolerance gaps below and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/environment-runtime/prepareRoomLocator.ts`. Tests: `src/internal/environment-runtime/roomFaces.test.ts` (calls `AutoMovieGeometryEnvironment.prepareRoomLocator`).
   * - Demand, early exits, staging | unresolved | Eagerly runs `measureRegionVolume(region.faces)` on every region during preparation even when the caller only invokes `at(point)` (never `measure(spaceId)`) OR when `openSides.length > 0` already proves `enclosed === false`. Counterexample: preparing 16 open-sided regions for point lookup alone evaluates `measureRegionVolume` 16 times even though `enclosed` is already `false` without volume computation. Owner: Geometry implementation. Repair: defer `measureRegionVolume` per region until first `measure(spaceId)` demand (or `at(point)` hit on a region with `openSides.length === 0`) and count zero volume evaluations for unhit/open regions.
   * - Independent groups, cancellation and backpressure | inapplicable | Synchronous preparation of one region list.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Exact BVH construction (`collisionIndex`) and closed-form face bounds/volume; no simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | used | Preserves `declarationIndex` order and builds one `collisionIndex` BVH over all regions; `facesBounds` runs only when `region.bounds` is omitted.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | Hardcodes unscaled `volumeCubicMeters > 1e-12` (line 62) and `eps = 1e-9` (line 83) with no scale derivation; see `measureRoomFacesVolume` and `IRoomLocator.at`. Recurrences, analytic derivatives, root isolation, linear programming, block solves, approximation fits | inapplicable | Direct geometric indexing. Owner: Geometry implementation. Repair: derive volume and AABB-probe bounds from region scale.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stateless factory returning a caller-owned `IRoomLocator` backed by `collisionIndex` with no module cache or `WeakMap`; discarded when caller releases the handle.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | `roomFaces.test.ts` counts `onRegionPrepared` across repeated probes, but lacks an N vs 2N BVH-pruning visit count on `at(point)`, deferred-volume count, and retained-byte measurement. Instancing and GPU | inapplicable | CPU spatial index. Owner: Geometry implementation. Repair: add N vs 2N probe-visit and deferred-volume work-count guards.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Prepares the `collisionIndex` BVH and `bySpaceId` map once per `prepareRoomLocator` handle with no global cache; survives appearance and mass edits and invalidates cleanly by constructing a new locator on room geometry edits. Missing proof of deferred volume work, N vs 2N probe pruning, and green CI. Owner: Geometry implementation. Repair: defer unrequested volume measurement and add public reuse/pruning proofs.
   *
   * - satisfied: false
   */
  export function prepareRoomLocator(
    regions: readonly IRoomRegionDescriptor[],
    onRegionPrepared?: (spaceId: string) => void,
  ): IRoomLocator {
    return prepareRoomLocatorInternal(regions, onRegionPrepared) as IRoomLocator;
  }

  /**
   * Resolve which compiled room or enclosed region contains a world-space point (#8812 / #8835).
   *
   * Inner `inside` regions take precedence over enclosing regions; undeclared overlaps
   * resolve to the earliest declared region.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/environment-runtime/roomOfPoint.ts` resolves point-in-region containment for any region set without subject-specific rules. Unverified on green CI (run 52459461403 red overall). Owner: Geometry implementation. Repair: fix single-probe over-preparation below and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/environment-runtime/roomOfPoint.ts` -> `prepareRoomLocator(regions).at(point)`. Tests: `src/internal/environment-runtime/roomFaces.test.ts` (calls `AutoMovieGeometryEnvironment.roomOfPoint`).
   * - Demand, early exits, staging, pruning, copy avoidance | unresolved | `roomOfPoint` calls `prepareRoomLocator(regions).at(point)` on every single query, which eagerly computes `measureRegionVolume(region.faces)` for ALL N regions, builds a `Map` for all N regions, and builds a full `collisionIndex` BVH only to answer one point and immediately discard everything! Counterexample: querying one point among N=16 disjoint rooms performs 16 full face-volume integrations and builds a 16-leaf BVH even though a direct AABB reject skips 15 rooms in O(1) each and only the single containing room (if `openSides.length === 0`) needs `measureRegionVolume`. Owner: Geometry implementation. Repair: run a direct AABB-filtered single-point check in `roomOfPoint` computing `measureRegionVolume` only for the winning candidate when `openSides.length === 0`, reserving `prepareRoomLocator` for multi-probe callers.
   * - Independent groups, cancellation, declared motion, closed forms, solving, simulation, simplify, approximation | inapplicable | Single-point static containment check delegating to `regionAtPoint`.
   * - Check final errors once | unresolved | Inherits unscaled `1e-12` volume threshold and `1e-9` AABB slack from `prepareRoomLocator`. Owner: Geometry implementation. Repair: derive thresholds from region scale.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stateless one-shot helper with no module cache or `WeakMap`, releasing all local structures on return.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | No work-count guard compares one-shot `roomOfPoint` face-read count against the eager `prepareRoomLocator` build. Instancing and GPU | inapplicable | CPU containment query. Owner: Geometry implementation. Repair: add N vs 2N face-read work-count guard catching eager non-containing region volume computation.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless one-shot lookup retaining no prepared query across calls; currently over-prepares a full `IRoomLocator` BVH and all room volumes only to discard them on return. Callers performing repeated queries should use `prepareRoomLocator`. Owner: Geometry implementation. Repair: eliminate transient BVH and non-containing volume preparation in `roomOfPoint`.
   *
   * - satisfied: false
   */
  export function roomOfPoint(
    regions: readonly IRoomRegionDescriptor[],
    point: IAutoMovieVector3,
  ): { readonly spaceId: string; readonly enclosed: boolean } | null {
    return roomOfPointInternal(regions, point);
  }

  /** One place node in a riding-place hierarchy (#8811). */
  export interface IRidingPlaceNode {
    readonly id: string;
    readonly parent: string | null;
    readonly part: readonly [string, ...string[]] | null;
    readonly port: string | null;
    readonly restOffset: IAutoMovieRigidTransform;
  }

  /** Topologically ordered riding-place tree and cycle report (#8811). */
  export interface IRidingPlaceOrder {
    readonly order: readonly IRidingPlaceNode[];
    readonly cycles: readonly (readonly string[])[];
    readonly errors: readonly string[];
  }

  /**
   * Order riding places parent-before-child and report dependency cycles while
   * keeping outside places intact (#8811).
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/environment-runtime/orderRidingPlaces.ts` computes deterministic topological parent-before-child ordering and cycle findings for any riding-place hierarchy without subject-specific rules. Finding-contract gap: `AutoMovieGeometryEnvironment.orderRidingPlaces` flattens `tree.faults` to `errors: tree.faults.map((f) => f.message)`, discarding structured source paths (`EnvironmentFault.path`). Engine CI run 52459461403 was red overall. Owner: Geometry implementation. Repair: verify whether structured path-bearing findings are required on the public return and confirm on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/environment-runtime/orderRidingPlaces.ts`. Tests: `src/internal/environment-runtime/orderRidingPlaces.test.ts` (calls `AutoMovieGeometryEnvironment.orderRidingPlaces`).
   * - Demand, early exits, staging | used | Visits each node once via 4-state marking (`0/1/2/3`) and short-circuits already resolved (`2`) or invalid (`3`) subtrees.
   * - Independent groups | used | Keeps acyclic components intact when an unrelated component has a cycle or missing parent.
   * - Shared results and proofs, cancellation and backpressure | inapplicable | Single synchronous O(V) topological sort.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Direct graph DFS topological sort with no solver or simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | Uses recursive `visit(node)` (can overflow JS call stack on deep parent chains) and `stack.indexOf(node.id)` (O(depth) scan on cycle extraction). Preserves declared order and canonicalizes cycle keys with `compareCodeUnits`. Owner: Geometry implementation. Repair: convert DFS to an explicit stack with O(1) index map for deep chains.
   * - Simplify inner calculations, bound approximation error, check final errors once | inapplicable | Pure discrete graph topology with no floating-point calculation.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stateless pure function with no module cache or `WeakMap`, discarding call-local maps on return; output `order` is reused directly by `poseRidingPlaces`.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | No N vs 2N node-visit work-count guard verifies linear O(V) traversal on deep chains and cycles. Instancing and GPU | inapplicable | CPU graph ordering. Owner: Geometry implementation. Repair: add N vs 2N work-count and deep-chain stack tests.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Prepares the acyclic topological `order` once per riding-place hierarchy so `poseRidingPlaces` reuses it across instants without re-sorting; stateless with no module cache or `WeakMap`, unaffected by appearance, mass, or instant carrier-pose changes, and recomputed only when parent links change. Lacks public edit/reuse count guard on green CI. Owner: Geometry implementation. Repair: add reuse proof across multiple instants and verify on green CI.
   *
   * - satisfied: false
   */
  export function orderRidingPlaces(
    nodes: readonly IRidingPlaceNode[],
  ): IRidingPlaceOrder {
    const tree = orderRidingPlacesInternal(nodes);
    return {
      order: tree.order,
      cycles: tree.cycles,
      errors: tree.faults.map((f) => f.message),
    };
  }

  /**
   * Carrier frame returned for one riding link at an instant: either relative
   * to `parentWorld`, or already in world coordinates when `absolute` is `true` (#8811).
   */
  export type RidingPlaceCarrierFrame =
    | IAutoMovieRigidTransform
    | { readonly frame: IAutoMovieRigidTransform; readonly absolute: true };

  /**
   * Compose world frames for an ordered riding-place tree at one instant,
   * applying each riding link's frame exactly once (#8811).
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/environment-runtime/poseRidingPlaces.ts` composes rigid world frames along any topologically ordered riding-place hierarchy without subject-specific rules. Unverified on green CI (run 52459461403 red overall). Owner: Geometry implementation. Repair: resolve allocation/accuracy checks below and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/environment-runtime/poseRidingPlaces.ts`. Tests: `src/internal/environment-runtime/orderRidingPlaces.test.ts`, `src/internal/part-model/resolvePartSpace.test.ts` (call `AutoMovieGeometryEnvironment.poseRidingPlaces`).
   * - Demand, early exits, staging | used | Evaluates each node in `order` exactly once (`onFrameComposed`), reusing parent world frames from `worldFrames` without re-traversing ancestors or rebuilding rest layouts.
   * - Independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Single-instant linear pass over a pre-ordered array.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Exact closed-form rigid transform composition (`SE(3)`) with no solver or simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | Calls `prepareCompose(parentWorld)(supplied)` and `prepareCompose(carrierWorld)(node.restOffset)` for every node (`poseRidingPlaces.ts:34-37`), allocating two closures and precomputing rotation matrices for single-use compositions instead of a direct `compose(a, b)` call; also allocates a wrapper `{ order, cycles: [], faults: [] }` on every public call (`AutoMovieGeometryEnvironment.ts:339`). Owner: Geometry implementation. Repair: call direct rigid-transform composition without per-node closure allocation and count allocations at N vs 2N.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | Quaternion/position composition inherits rigid-transform accuracy, but no test checks composed orientation/position drift against the 0.5 deg / 0.5% spatial limits on deep riding chains or checks non-unit carrier quaternions. Recurrences, analytic derivatives, root isolation, linear programming, block solves, approximation fits | inapplicable | Direct transform product. Owner: Geometry implementation. Repair: test deep-chain composition accuracy and normalization.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Consumes precomputed `order` from `orderRidingPlaces` with no module cache or `WeakMap`, releasing `worldFrames` to the caller.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | `orderRidingPlaces.test.ts` checks `onFrameComposed` counts, but lacks N vs 2N scaling against a naive ancestor-recomposition control and allocation counts for `prepareCompose`. Instancing and GPU | inapplicable | CPU transform pass. Owner: Geometry implementation. Repair: add N vs 2N work-count guard vs ancestor-walk control.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless instant evaluator reusing the topological `order` prepared once by `orderRidingPlaces` with no module cache or `WeakMap`; unaffected by appearance or mass edits and recomposes only from instant carrier frames and `restOffset`. Lacks N vs 2N scaling control and green CI confirmation. Owner: Geometry implementation. Repair: add N vs 2N control and verify on green CI.
   *
   * - satisfied: false
   */
  export function poseRidingPlaces(
    order: readonly IRidingPlaceNode[],
    partFrameAtInstant: (
      node: IRidingPlaceNode,
      parentWorld: IAutoMovieRigidTransform,
    ) => RidingPlaceCarrierFrame,
    onFrameComposed?: (placeId: string) => void,
  ): ReadonlyMap<string, IAutoMovieRigidTransform> {
    return poseRidingPlacesInternal(
      { order, cycles: [], faults: [] },
      partFrameAtInstant,
      onFrameComposed,
    );
  }

  /** One separately declared space occurrence participating in a joined route graph (#8813). */
  export interface IJoinedSpaceOccurrence {
    readonly occurrenceId: string;
    readonly graph: IAutoMovieEnvironmentRouteGraph;
    readonly frame?: IAutoMovieRigidTransform;
  }

  /** Declared inter-space link between two occurrence portals or moving part ports (#8813). */
  export interface IJoinedLinkDeclaration {
    readonly id: string;
    /** Nominal uninterrupted crossing time for the entire link, in seconds. */
    readonly duration?: number;
    readonly support?: IAutoMovieRouteManner.Support;
    readonly fromOccurrence: string;
    readonly fromPortal: string;
    readonly toOccurrence: string;
    readonly toPortal: string;
    readonly reach?: number;
    readonly control?: { readonly name: string; readonly min: number; readonly max: number };
    readonly direction?: "from-to" | "to-from" | "both";
    readonly width?: number;
    readonly height?: number | null;
  }

  /** Reason an inter-space link was refused at the asked instant (#8813). */
  export interface IJoinedLinkRefusal {
    readonly linkId: string;
    readonly kind: "missing-port" | "reach" | "control" | "sill" | "width" | "height" | "gap" | "one-way";
    readonly measured: number | null;
    readonly limit: number | null;
    readonly message: string;
  }

  /** Instant state callbacks for evaluating declared inter-space links (#8813). */
  export interface IJoinedLinkState {
    /**
     * Caller-supplied world frame lookup for one occurrence portal or moving part port at the queried instant.
     *
     * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
     *
     * Callback member of `IJoinedLinkState` invoked by `prepareJoinedEnvironmentLinks` (`src/internal/environment-runtime/prepareJoinedEnvironmentLinks.ts:192-197`) only for links in the active slice, keeping instant pose state outside Geometry without subject rules. Unverified on green CI. Owner: Geometry implementation. Repair: verify under green CI.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
     *
     * Consumer: `prepareJoinedEnvironmentLinks` (`src/internal/environment-runtime/prepareJoinedEnvironmentLinks.ts`). Tests: `src/internal/environment-runtime/environmentLinks.test.ts`.
     * - Demand, early exits | used | `routeAt` invokes `portFrame` only on links in the demanded connected component when `includeGlobalRefusals` is false.
     * - Staging, independent groups, cancellation, declared motion, closed forms, solving, simulation, representation, simplify, approximation, final errors, reuse, instancing, GPU | inapplicable | Caller state callback contract; assessed through `prepareJoinedEnvironmentLinks`.
     * - Count | unresolved | Repeated endpoints shared by K inter-space links call `portFrame(occ, port)` once per link endpoint instead of memoizing per `(occ, port)` within `evaluateEntries`, and full engine CI run 52459461403 was red overall. Owner: Geometry implementation. Repair: memoize per-port lookup within one `evaluateEntries` call if shared ports are frequent and verify on green CI.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
     *
     * Instant state callback with no retained cache across instants inside Geometry. Unverified on green CI. Owner: Geometry implementation. Repair: verify with `prepareJoinedEnvironmentLinks` on green CI.
     *
     * - satisfied: false
     */
    readonly portFrame: (
      occurrenceId: string,
      portalId: string,
    ) => IAutoMovieRigidTransform | undefined;
    /**
     * Caller-supplied scalar control value lookup (e.g. door openness) for gated inter-space links.
     *
     * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
     *
     * Optional callback member of `IJoinedLinkState` invoked in `src/internal/environment-runtime/prepareJoinedEnvironmentLinks.ts:227` only when a link declares `spec.control` and passes `reach`, without subject-specific rules. Unverified on green CI. Owner: Geometry implementation. Repair: verify under green CI.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
     *
     * Consumer: `prepareJoinedEnvironmentLinks` (`src/internal/environment-runtime/prepareJoinedEnvironmentLinks.ts:227`). Tests: `src/internal/environment-runtime/environmentLinks.test.ts`.
     * - Demand, early exits | used | Skipped when `spec.control === undefined` or when an earlier missing-port / reach refusal rejects the link.
     * - Staging, independent groups, cancellation, declared motion, closed forms, solving, simulation, representation, simplify, approximation, final errors, reuse, count, instancing, GPU | inapplicable | Caller scalar callback contract; exact inclusive control bounds tested in `environmentLinks.test.ts`, pending green full engine CI.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
     *
     * Stateless instant callback with no retained storage across calls. Unverified on green CI. Owner: Geometry implementation. Repair: verify on green CI.
     *
     * - satisfied: false
     */
    readonly controlValue?: (name: string) => number | undefined;
  }

  /** Route result across a joined instant graph (#8813). */
  export interface IJoinedRouteResult {
    readonly reachable: boolean;
    readonly portals: readonly string[];
    readonly connectors: readonly string[];
    readonly length: number;
    readonly edgesRead: number;
    readonly refusals: readonly IJoinedLinkRefusal[];
  }

  /** Joined route graph at one instant across separately declared spaces (#8813). */
  export interface IJoinedRouteAnswer {
    readonly graph: IAutoMovieEnvironmentRouteGraph;
    readonly refusals: readonly IJoinedLinkRefusal[];
    /**
     * Route between two qualified portals on this instant's joined route graph.
     *
     * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
     *
     * Method of `IJoinedRouteAnswer` (`src/environment/AutoMovieGeometryEnvironment.ts:435,464`) delegating to `src/internal/environment-runtime/routeJoinedSpaces.ts` for any qualified portal pair without subject-specific rules. Unverified on green CI (run 52459461403 red overall). Owner: Geometry implementation. Repair: verify on green CI.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
     *
     * Implementation: `src/internal/environment-runtime/routeJoinedSpaces.ts`. Tests: `src/internal/environment-runtime/environmentLinks.test.ts`.
     * - Demand, early exits, active traversal | used | Explores only outgoing edges reachable from `from` over pre-indexed `outgoing` and `dynamicOutgoing` maps, reporting `edgesRead`.
     * - Staging, independent groups, shared results, cancellation, declared motion, closed forms, solving, simulation, simplify, approximation, final errors, reuse, instancing, GPU | inapplicable | Graph shortest-path lookup over the instant's joined adjacency; assessed together with `prepareJoinedEnvironmentLinks`.
     * - Count | unresolved | Full engine CI run 52459461403 was red overall; no standalone N vs 2N scaling guard isolates `IJoinedRouteAnswer.route` across repeated calls on one instant. Owner: Geometry implementation. Repair: verify on green CI.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
     *
     * Reuses the instant's `outgoing` and `dynamicOutgoing` maps across repeated `route(from, to)` calls with zero graph rebuilding and no module cache; invalidates when a new instant is evaluated via `at(state)`. Unverified on green CI. Owner: Geometry implementation. Repair: verify on green CI.
     *
     * - satisfied: false
     */
    readonly route: (from: string, to: string) => IJoinedRouteResult;
  }

  /** Once-prepared qualified adjacency across separately declared spaces (#8813). */
  export interface IPreparedJoinedEnvironmentLinks {
    /**
     * Evaluate all declared inter-space links at one instant without rebuilding static space adjacency.
     *
     * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
     *
     * Method of `IPreparedJoinedEnvironmentLinks` (`src/internal/environment-runtime/prepareJoinedEnvironmentLinks.ts:413-415`) evaluating all inter-space links at one instant without subject rules. Unverified on green CI. Owner: Geometry implementation. Repair: verify on green CI.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
     *
     * Implementation: `src/internal/environment-runtime/prepareJoinedEnvironmentLinks.ts` (`evaluateEntries(..., true)`). Tests: `src/internal/environment-runtime/environmentLinks.test.ts`.
     * - Demand, early exits, staging, shared results and proofs | used | Reuses pre-qualified `basePortals`, `baseLinks`, `baseOutgoing`, and `preparedEntries` built once in `prepareJoinedEnvironmentLinks`; evaluates only dynamic inter-space links per instant.
     * - Independent groups, cancellation, declared motion, closed forms, solving, simulation, simplify, approximation, final errors | inapplicable | Exact binary64 link admission checks (exact inclusive limits, no blanket epsilon) inherited from `prepareJoinedEnvironmentLinks`.
     * - Copy avoidance, reuse, count | unresolved | Copies `[...basePortals, ...extraPortals]` and `[...baseLinks, ...dynamicLinks]` whenever any dynamic edge or extra portal is active, so repeated `at(state)` calls on large static graphs allocate O(|baseLinks|) arrays per instant. Instancing and GPU | inapplicable | CPU graph assembly. Owner: Geometry implementation. Repair: avoid copying full `baseLinks` when callers only route, or document/bound allocation counts at N vs 2N on green CI.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
     *
     * Reuses static qualified portals and internal links across instants with zero static rebuild and no module cache; survives appearance and mass edits and requires fresh preparation only when space graphs or link declarations change. Unverified on green CI. Owner: Geometry implementation. Repair: verify on green CI.
     *
     * - satisfied: false
     */
    readonly at: (state: IJoinedLinkState) => IJoinedRouteAnswer;
    /**
     * Route between two qualified portals at one instant, evaluating only demanded
     * component links unless `includeGlobalRefusals` is `true`.
     *
     * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
     *
     * Method of `IPreparedJoinedEnvironmentLinks` (`src/internal/environment-runtime/prepareJoinedEnvironmentLinks.ts:416-436`) answering demanded-component instant routes across any joined space set without subject rules. Unverified on green CI. Owner: Geometry implementation. Repair: resolve slice-cache finding below and verify on green CI.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
     *
     * Implementation: `src/internal/environment-runtime/prepareJoinedEnvironmentLinks.ts:416-436`. Tests: `src/internal/environment-runtime/environmentLinks.test.ts` (verifies demanded-component link evaluation vs `joinEnvironmentLinks` full evaluation).
     * - Demand, early exits, independent groups, active traversal | used | `from === to && !includeGlobalRefusals` returns immediately with `edgesRead: 0`; evaluates only inter-space links in the connected component of `{from, to}` without allocating full `graph.portals`/`graph.links` copies (`buildGraph: false`).
     * - Staging, shared results and proofs, reuse | unresolved | `demandedEntriesFor(from, to)` caches by asymmetric pair key `` `${from}\0${to}` `` with a 64-entry cap and runs a BFS over `componentAdj` on every unseen pair (even reversed `(to, from)` or another pair in the same component!). Counterexample: querying >64 distinct portal pairs in one large prepared graph re-runs O(V+E) BFS and O(|links|) scan per pair, whereas precomputing static connected-component IDs once in `prepareJoinedEnvironmentLinks` gives O(1) lookup with zero per-query BFS and no cap eviction. Owner: Geometry implementation. Repair: precompute connected-component IDs and per-component link buckets once during `prepareJoinedEnvironmentLinks` and verify O(1) lookup at N vs 2N.
     * - Cancellation, declared motion, closed forms, solving, simulation, simplify, approximation, final errors, instancing, GPU | inapplicable | Discrete graph routing with exact inclusive admission inequalities.
     * - Count | unresolved | `environmentLinks.test.ts` proves demanded-slice savings vs `joinEnvironmentLinks`, but full engine CI run 52459461403 was red overall and no test exercises >64 distinct portal pairs to catch `sliceCache` cap misses. Owner: Geometry implementation. Repair: replace bounded pair cache with O(1) component buckets and verify on green CI.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
     *
     * Reuses static qualified adjacency and per-handle component slices with zero global cache; survives appearance and mass edits and updates instant state per call without mutating prepared static state. Replace bounded pair-key `sliceCache` with O(1) static component buckets and verify on green CI. Owner: Geometry implementation. Repair: precompute static component buckets during preparation.
     *
     * - satisfied: false
     */
    readonly routeAt: (props: {
      readonly from: string;
      readonly to: string;
      readonly state: IJoinedLinkState;
      readonly includeGlobalRefusals?: boolean;
    }) => IJoinedRouteResult;
  }

  /**
   * Prepare qualified portals, internal links, and static portal-component adjacency
   * once for separately declared used space occurrences (#8813).
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/environment-runtime/prepareJoinedEnvironmentLinks.ts` prepares static qualified portals, transformed internal route links, and component adjacency for any set of space occurrences and inter-space link declarations without subject-specific rules. Unverified on green CI (run 52459461403 red overall). Owner: Geometry implementation. Repair: resolve component-bucket finding below and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/environment-runtime/prepareJoinedEnvironmentLinks.ts`. Tests: `src/internal/environment-runtime/environmentLinks.test.ts` (calls `AutoMovieGeometryEnvironment.prepareJoinedEnvironmentLinks` across N/2N comparisons against `joinEnvironmentLinks`).
   * - Demand, early exits, staging, independent groups, shared results and proofs | used | Transforms each occurrence's portals and internal links once (`prepareCompose`/`preparePoint`) and restricts `routeAt` to demanded components; exact inclusive limits reject NaN and any positive excess without blanket epsilons.
   * - Cancellation and backpressure | inapplicable | Single synchronous static preparation pass.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Exact binary64 Euclidean distance (`hypotBinary64`) and inclusive range checks; no simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | Preserves declaration order for portals, links, and refusals, but `demandedEntriesFor` stores a capped 64-entry asymmetric `(from, to)` BFS cache instead of precomputing static connected-component buckets once in O(V+E) during preparation (see `IPreparedJoinedEnvironmentLinks.routeAt`). Owner: Geometry implementation. Repair: precompute component IDs and per-component link lists once during preparation.
   * - Simplify inner calculations, bound approximation error, check final errors once | used | Exact binary64 inclusive checks (`<=`, `>=`) tested at exact boundary, over-limit, under-limit, and `NaN` in `environmentLinks.test.ts`; no approximation fit required. Unverified on a green full engine CI run.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Returns caller-owned `IPreparedJoinedEnvironmentLinks` handle with zero module cache or `WeakMap`, releasing all maps when the handle is discarded.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | `environmentLinks.test.ts` verifies prepared vs cold `joinEnvironmentLinks` counts, but full engine CI run 52459461403 was red overall and >64 distinct `(from, to)` pair queries are untested. Instancing and GPU | inapplicable | CPU graph preparation. Owner: Geometry implementation. Repair: replace pair BFS cache with O(1) component buckets and confirm on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Prepares qualified space adjacency and static link clearances once per handle with zero module cache or `WeakMap`; survives appearance, mass, and instant port-frame/control changes and requires fresh preparation only when space topology or link declarations change. Pending O(1) component-bucket replacement for the 64-entry pair cache and green full engine CI confirmation. Owner: Geometry implementation. Repair: precompute static component buckets and verify on green CI.
   *
   * - satisfied: false
   */
  export function prepareJoinedEnvironmentLinks(props: {
    readonly spaces: readonly IJoinedSpaceOccurrence[];
    readonly links: readonly IJoinedLinkDeclaration[];
    readonly body?: {
      readonly width: number;
      readonly height: number;
      readonly maxStepHeight?: number;
      readonly maxGap?: number;
    };
  }): IPreparedJoinedEnvironmentLinks {
    const prepared = prepareJoinedEnvironmentLinksInternal(props);
    return {
      at: (state) => {
        const joined = prepared.at(state);
        return {
          graph: joined.graph,
          refusals: joined.refusals,
          route: (from, to) => routeJoinedSpacesInternal({ joined, from, to }),
        };
      },
      routeAt: (routeProps) => prepared.routeAt(routeProps),
    };
  }

  /**
   * Join route graphs of separately declared used space occurrences at one instant
   * and prepare O(local) route queries across them (#8813).
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/environment-runtime/joinEnvironmentLinks.ts` delegates directly to `prepareJoinedEnvironmentLinks(...).at(props.state)` for any space occurrence set and instant state without subject-specific rules. Unverified on green CI (run 52459461403 red overall). Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/environment-runtime/joinEnvironmentLinks.ts` -> `prepareJoinedEnvironmentLinks`. Tests: `src/internal/environment-runtime/environmentLinks.test.ts` (calls `AutoMovieGeometryEnvironment.joinEnvironmentLinks` on boundary, NaN, and multi-occurrence cases).
   * - Demand, early exits, staging | unresolved | One-shot wrapper always builds `componentAdj` (unused by `.at(state)`) and allocates full `basePortals`/`baseLinks` arrays before returning; callers querying multiple instants should use `prepareJoinedEnvironmentLinks`. Owner: Geometry implementation. Repair: build `componentAdj` lazily on first `routeAt` call so one-shot `joinEnvironmentLinks` and `at` pay zero component-adjacency setup.
   * - Independent groups, shared results and proofs, cancellation, declared motion, closed forms, solving, simulation, representation, simplify, approximation, final errors, reuse, count, instancing, GPU | unresolved | Inherits `prepareJoinedEnvironmentLinks` exact inclusive inequalities and red CI status (run 52459461403); `environmentLinks.test.ts` uses `joinEnvironmentLinks` as the unoptimized cold control against `prepareJoinedEnvironmentLinks`. Owner: Geometry implementation. Repair: defer `componentAdj` construction in `prepareJoinedEnvironmentLinks` and confirm on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless one-shot helper with no module cache or `WeakMap`, delegating to `prepareJoinedEnvironmentLinks` and releasing internal preparation state when the returned `IJoinedRouteAnswer` is discarded. Currently pays eager `componentAdj` construction that `at(state)` never reads. Owner: Geometry implementation. Repair: defer `componentAdj` build to `routeAt`.
   *
   * - satisfied: false
   */
  export function joinEnvironmentLinks(props: {
    readonly spaces: readonly IJoinedSpaceOccurrence[];
    readonly links: readonly IJoinedLinkDeclaration[];
    readonly state: IJoinedLinkState;
    readonly body?: {
      readonly width: number;
      readonly height: number;
      readonly maxStepHeight?: number;
      readonly maxGap?: number;
    };
  }): IJoinedRouteAnswer {
    const joined = joinEnvironmentLinksInternal(props);
    return {
      graph: joined.graph,
      refusals: joined.refusals,
      route: (from, to) => routeJoinedSpacesInternal({ joined, from, to }),
    };
  }

  /**
   * Resolve declared station `approach`, `use`, and `leave` sites and clear-area solid
   * overlaps in one frame evaluation per station without moving any solid (#8809).
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/environment-runtime/resolveSpaceStations.ts` computes static `approach`, `use`, and `leave` frames and clear-area overlap reports for any declared stations, anchor frames, and solid bounds without naming actions, poses, time, or subjects. No public `AutoMovieGeometryEnvironment.resolveSpaceStations` test exists in `packages/geometry` (only internal `src/internal/environment-runtime/resolveSpaceStations.test.ts`), and engine CI run 52459461403 was red overall. Owner: Geometry implementation. Repair: add public tests and fix OBB/math gaps below.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/environment-runtime/resolveSpaceStations.ts`. Tests: `src/internal/environment-runtime/resolveSpaceStations.test.ts` (internal import only).
   * - Demand, early exits, staging | used | Skips `collisionIndex` when `solids` is empty and skips `clearArea` bounds/queries when `station.clearArea` is omitted; evaluates one station frame per valid station (`onStationResolved`).
   * - Independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Single synchronous pass over declared stations.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Closed-form yaw orientation and rigid offset composition without simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | Uses `collisionIndex` broadphase pruning and preserves declared station order, but constructs both `prepareCompose(stationFrame)` and `preparePoint(stationFrame)` (plus three `environmentFrame` allocations) per station, extracting the rotation matrix twice per station with `clearArea`. Owner: Geometry implementation. Repair: reuse one prepared frame transform per station.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | Two concrete defects: (1) `boxOverlapDepth(clearAreaBounds, solid.bounds)` (line 161) tests the world AABB of the rotated clear area instead of its oriented box; counterexample: a station rotated 45 deg around Y inflates its world AABB by sqrt(2) and reports false solid overlaps in the empty corners outside the actual clear area; (2) computes yaw via `(atan2Binary64(dx, dz) * 180) / Math.PI` followed by `YAW_AXIS(yawDeg)` (`sin`/`cos` of half-angle) when `(dx/horiz, dz/horiz)` already yields the half-angle Y-axis quaternion in closed form with one `Math.sqrt` and zero trig calls. Also hardcodes unscaled `EPS = 1e-12` and trusts non-array `station.focus` finiteness without validation. Recurrences, analytic derivatives, root isolation, linear programming, block solves, approximation fits | inapplicable | Direct frame math. Owner: Geometry implementation. Repair: check exact OBB-vs-AABB separation after BVH broadphase, use closed-form half-angle quaternion from `(dx, dz)` without `atan2`/`sin`/`cos`, validate finite `focus` coordinates, and test rotated clear areas.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stateless per call with call-local `collisionIndex` released on return (`YAW_AXIS` is a pure constant closure over fixed `{0,1,0}` with no mutable cache).
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | Internal test checks `onStationResolved` counts, but no public test counts BVH solid probes at N vs 2N solids or proves zero trig calls. Instancing and GPU | inapplicable | CPU station resolver. Owner: Geometry implementation. Repair: add public N vs 2N solid-probe and rotated-OBB tests.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless call building a call-local `collisionIndex` over `solids` and discarding it on return with no module cache or `WeakMap`; unaffected by appearance or mass edits and recomputes when anchors, stations, or solid bounds change. Missing public tests and green CI verification. Owner: Geometry implementation. Repair: add public export tests and verify on green CI.
   *
   * - satisfied: false
   */
  export function resolveSpaceStations(
    props: Parameters<typeof resolveSpaceStationsInternal>[0],
  ): ReturnType<typeof resolveSpaceStationsInternal> {
    return resolveSpaceStationsInternal(props);
  }

  /**
   * Reconcile declared terrain border seams across adjacent parcels using border-only
   * samples and public-named path/stream/water continuations (#8816).
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/environment-runtime/reconcileTerrainBorders.ts` inspects declared shared 1D borders across any terrain parcels and matches public-named paths, streams, and waters without subject-specific rules. No public `AutoMovieGeometryEnvironment.reconcileTerrainBorders` test exists in `packages/geometry` (only internal `src/internal/environment-runtime/terrainBorder.test.ts`), and engine CI run 52459461403 was red overall. Owner: Geometry implementation. Repair: fix fake zero blended residuals below, add public tests, and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/environment-runtime/reconcileTerrainBorders.ts`. Tests: `src/internal/environment-runtime/terrainBorder.test.ts` (internal import only).
   * - Demand, early exits, staging | unresolved | Prepares `prepareGroundRule(p.rule)` eagerly for every parcel in `props.parcels` (lines 38-41) even for parcels with zero borders that no other parcel references as a neighbor; `continueNamedFeatures` rebuilds three `Map`s (`neighborPaths`, `neighborStreams`, `neighborWaters`) per border. Owner: Geometry implementation. Repair: prepare `prepareGroundRule` lazily on first parcel border participation and index neighbor named features once per referenced parcel.
   * - Independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Single synchronous pass over declared borders.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Evaluates ground height rules along 1D border segments without simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | Samples only the 1D shared border segment (independent of parcel interior area), but `steps = Math.max(4, Math.min(128, Math.ceil(span / sampleStep)))` caps samples at 128 regardless of span length, missing narrower features on long borders; and `continueNamedFeatures` reports the border segment `midpoint` for every path/stream/water continuation instead of the feature's actual border crossing point. Owner: Geometry implementation. Repair: derive border station density from feature/rule tolerance without a silent 128 cap and compute actual feature-border crossing coordinates.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | Concrete correctness defect: lines 173-175 set `matchedHeightDiff = blended ? 0 : maxHeightDiff` and `matchedSlopeDiff = blended ? 0 : maxSlopeDiff` while `reconciledRules` returns the unmodified `p.rule` (`lines 40, 211`), reporting zero remaining height/slope error for `heightRule === "blend"` without actually constructing a blended height rule or measuring residual error! Also uses 4 extra finite-difference `reader.height` evaluations per station across `probeDist` (querying outside the parcel boundary without clamping) instead of analytic derivatives where available, and hardcodes unscaled `EPS = 1e-4`, `SLOPE_EPS = 0.05`, `WIDTH_EPS = 1e-3`. Owner: Geometry implementation. Repair: construct real blended border height rules (or report actual unblended residual honestly), avoid out-of-parcel finite-difference probes, and add independent blended-height residual tests.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stateless per call with call-local `readers` map released on return and no module cache or `WeakMap`.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | Internal test checks border samples vs interior area, but lacks public export tests, unreferenced-parcel preparation counts (0 expected), and N vs 2N border counts. Instancing and GPU | inapplicable | CPU border check. Owner: Geometry implementation. Repair: add public work-count guards for unreferenced parcels and N vs 2N borders.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless call preparing per-parcel `prepareGroundRule` readers inside one invocation and releasing them on return, with no module cache or `WeakMap`. Currently over-prepares unreferenced parcels and returns unmodified `reconciledRules` on `"blend"`. Owner: Geometry implementation. Repair: make parcel reader preparation lazy and emit real blended rules.
   *
   * - satisfied: false
   */
  export function reconcileTerrainBorders(
    props: Parameters<typeof reconcileTerrainBordersInternal>[0],
  ): ReturnType<typeof reconcileTerrainBordersInternal> {
    return reconcileTerrainBordersInternal(props);
  }

  /**
   * Evaluate releasable wall pieces against openings and answer timed pre-release vs
   * post-release state for one wall without compiling sibling walls (#8818).
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/environment-runtime/evaluateWallRelease.ts` validates releasable wall pieces against openings and returns a single-wall timed state reader without compiling sibling walls or holding subject-specific rules. No public `AutoMovieGeometryEnvironment.evaluateWallRelease` test exists in `packages/geometry` (only internal `src/internal/environment-runtime/environmentLayout.test.ts`), and engine CI run 52459461403 was red overall. Owner: Geometry implementation. Repair: fix rotated-wall frame and overlap defects below, add public tests, and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/environment-runtime/evaluateWallRelease.ts`. Tests: `src/internal/environment-runtime/environmentLayout.test.ts` (internal import only).
   * - Demand, early exits, staging | used | Operates on one wall (`onWallCompiled`) without touching sibling walls; rejects duplicate/empty ids and non-positive areas before opening checks.
   * - Independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Single-wall evaluation.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Exact 2D planar area/boolean checks and instant threshold switching (`second >= rep.from`); no simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | Three concrete inefficiencies: (1) runs full `combinePlanarRegions(..., "intersection")` for every `(release, opening)` pair without a cheap 2D AABB reject first; (2) `atInstant` computes `drawnFaceAreaSquareMeters` via `pieces.filter(p => releasedPieceIds.includes(p.id))` (O(P^2) linear `.includes()`) instead of accumulating `releasedArea` in the loop that already iterates `pieces`; (3) `atInstant` reconstructs `environmentShape(...)` for every unreleased static piece on every instant query instead of preparing each static piece's collision shape once before returning `atInstant`. Owner: Geometry implementation. Repair: add 2D AABB reject before `combinePlanarRegions`, accumulate `releasedArea` in O(P), prebuild static piece shapes once, and add N vs 2N counts.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | Two concrete geometry defects: (1) lines 113-135 place `pieceFrame.position` at `wallFrame.position + (cx, cy, 0)` and compute world `bounds` as `pieceFrame.position +/- (halfW, halfH, halfT)` WITHOUT rotating `(cx, cy, 0)` or the half-extents by `wallFrame.rotation`! Counterexample: a wall rotated 90 deg around Y places every released piece along world +X instead of along the rotated wall plane and emits wrong bounds; (2) never checks pairwise overlap between two releases on the same wall, so overlapping releases double-subtract volume and area and break volume conservation (`uncut = remaining + sum(pieces)`). Also hardcodes unscaled `EPS = 1e-9`. Owner: Geometry implementation. Repair: transform piece centers and bounds through `preparePoint(wallFrame)` / `wallFrame.rotation`, reject overlapping releases on one wall, and test rotated walls and overlapping releases.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | unresolved | Stateless factory with no module cache or `WeakMap`, but `atInstant` rebuilds static `environmentShape` per unreleased piece on every call instead of reusing prepared static shapes. Owner: Geometry implementation. Repair: prepare static rest `environmentShape` once per piece and verify zero rebuilds across repeated `atInstant` calls.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | No N vs 2N opening/release or repeated `atInstant` allocation work-count guard exists. Instancing and GPU | inapplicable | CPU wall-release query. Owner: Geometry implementation. Repair: add public N vs 2N work-count guards.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Prepares `pieces` once per wall handle with no module cache or `WeakMap`, surviving unrelated sibling-wall, appearance, or mass edits; however `atInstant` currently reconstructs static rest `environmentShape` objects on every call and lacks a public zero-rebuild proof. Owner: Geometry implementation. Repair: prebuild static rest piece shapes once and verify across repeated `atInstant` calls.
   *
   * - satisfied: false
   */
  export function evaluateWallRelease(
    props: Parameters<typeof evaluateWallReleaseInternal>[0],
  ): ReturnType<typeof evaluateWallReleaseInternal> {
    return evaluateWallReleaseInternal(props);
  }

  /**
   * Prepare the conservative shot-scoped occurrence bounds index over compiled placements
   * backed directly by `collisionIndex` (#8819).
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/environment-runtime/prepareOccurrenceIndex.ts` prepares one conservative AABB index over any compiled placement list backed directly by `collisionIndex` without subject-specific rules. No public `AutoMovieGeometryEnvironment.prepareOccurrenceIndex` test exists in `packages/geometry` (only internal `src/internal/environment-runtime/environmentScene.test.ts`), and engine CI run 52459461403 was red overall. Owner: Geometry implementation. Repair: add public export tests and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/environment-runtime/prepareOccurrenceIndex.ts` -> `collisionIndex`. Tests: `src/internal/environment-runtime/environmentScene.test.ts` (internal import only).
   * - Demand, early exits, staging | unresolved | `selectForShot` exits early when `passes.length === 0`, but when an unbounded pass (`pass.volume === null`) appears after one or more bounded passes it runs all earlier `queryBounds(pass.volume)` BVH lookups and `onCandidateRead` callbacks before the unbounded pass forces keeping every placement anyway! Counterexample: `[boundedPass, panoramicNullPass]` performs full BVH queries for `boundedPass` only to return all placements at the second pass. Owner: Geometry implementation. Repair: scan `props.passes` once for any `pass.volume === null` first and return `[...placements]` immediately with zero BVH queries.
   * - Independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Single synchronous index build and pass selection.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Exact conservative AABB overlap pruning via `collisionIndex`; no simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | `queryVolume` unconditionally spreads `[...unbounded]` and pushes hits; `selectForShot` allocates a `Set<string>` even for a single bounded pass with zero unbounded placements where `collisionIndex` already yields distinct placements. Note also that returning `unbounded` before bounded hits changes declared placement order relative to `placements`. Owner: Geometry implementation. Repair: skip `keptIds` `Set` when `passes.length === 1 && unbounded.length === 0` and verify whether output order must preserve declaration order.
   * - Simplify inner calculations, bound approximation error, check final errors once | inapplicable | Exact AABB interval overlap inequalities via `collisionIndex` (conservative culling never drops overlapping or null-bounds occurrences).
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Reuses `collisionIndex` directly (no second spatial index), holds no module cache or `WeakMap`, and releases with the returned handle.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | Internal test checks culling counts, but lacks public export tests, unbounded-pass early-exit count (`0` BVH probes), and N vs 2N BVH pruning bounds across repeated `queryVolume`/`selectForShot` calls. Instancing and GPU | inapplicable | CPU spatial culling index. Owner: Geometry implementation. Repair: add public N vs 2N work-count guards.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Prepares one `collisionIndex` BVH once per placement set with no module cache or `WeakMap`; survives appearance and mass edits (which leave bounds unchanged) and requires fresh preparation when placement bounds change. Missing public export tests, unbounded-pass early exit, and green CI confirmation. Owner: Geometry implementation. Repair: add public reuse/invariance tests and verify on green CI.
   *
   * - satisfied: false
   */
  export function prepareOccurrenceIndex(
    placements: Parameters<typeof prepareOccurrenceIndexInternal>[0],
  ): ReturnType<typeof prepareOccurrenceIndexInternal> {
    return prepareOccurrenceIndexInternal(placements);
  }

  /**
   * Prepare shared water surface, wet-line, wade-depth, flow, and underwater camera medium
   * queries once per water body for ground, routes, physics buoyancy, and film views (#8829).
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/environment-runtime/prepareWaterQuery.ts` prepares static water surface, wet-line, route wade-depth, and underwater medium queries for any water body set without subject-specific rules or fluid simulation. No public `AutoMovieGeometryEnvironment.prepareWaterQuery` test exists in `packages/geometry` (only internal `src/internal/environment-runtime/environmentScene.test.ts` and downstream Physics tests), and engine CI run 52459461403 was red overall (plus #8829 Physics test landed after `98ac3431c2c5`). Owner: Geometry implementation. Repair: fix linear water scan and coverage/sampling defects below, add public Geometry tests, and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/environment-runtime/prepareWaterQuery.ts`. Tests: `src/internal/environment-runtime/environmentScene.test.ts` (internal import only).
   * - Demand, early exits, staging | unresolved | Two concrete defects: (1) `surfaceAt` and `mediumAt` linearly scan ALL `records` with NO spatial index (`collisionIndex` is built only for `covers`, not for `waters`!); (2) inside `surfaceAt` (lines 176-182), `evalLevel(rec, x, z, second)` evaluates all `cosBinary64` wave components BEFORE `containsXZ(rec, x, z, testY)` rejects distant water bodies, wasting wave trig on every non-matching bounded water body! Counterexample: querying one point across N vs 2N disjoint bounded wave pools evaluates all wave cosines for O(N) pools instead of O(1) via a spatial index. Also `prepareWavesOnce` calls `sinBinary64(0)` solely to keep an unused import alive (line 324). Owner: Geometry implementation. Repair: index bounded water bodies with `collisionIndex` (separating `unbounded`), reject XZ bounds before evaluating waves, and remove dead `sinBinary64(0)`.
   * - Independent groups, shared results and proofs | used | Wave components and `toLocal`/`worldFlow` are prepared once per water body (`wavesPreparedCount`) and shared across ground, route, buoyancy, and camera medium readers.
   * - Cancellation and backpressure | inapplicable | Synchronous query preparation and lookup.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Closed-form gravity-horizontal plane (`localWetLineY`) and Gerstner cosine elevation with no fluid simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | Missing spatial pruning over `records` (above); `localWetLineY` calls `rotateVector` three times on unit basis vectors instead of directly reading the quaternion's Y-row. Stable declared order preserved for overlapping waters. Owner: Geometry implementation. Repair: index bounded waters with `collisionIndex` and extract quaternion Y-row directly.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | Three concrete accuracy defects: (1) `isCoveredAt` hardcodes `max.y: 1e6` (line 119), silently missing any cover above `y = 1e6` m; (2) `fluidDepth` (lines 240-264) samples ONLY segment vertices and midpoints with no wave-amplitude upper bound or extremum check, so a wave crest or narrow deep pool between vertex and midpoint can be missed; (3) `localWetLineY` evaluates `evalLevel` at `levelAnchor` rather than at the queried world `(x, z)` when waves are present, and `type === "sea"` collapses the spectrum to one single swell component without a documented error bound. Also hardcodes unscaled `EPS = 1e-6`. Owner: Geometry implementation. Repair: use `Infinity` (or cover-index max Y) for vertical cover probes, bound wave crests analytically in `fluidDepth`, evaluate waves at queried world `(x, z)` in `localWetLineY`, and document/test sea spectrum error bounds.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stateless factory returning a caller-owned `IQuery` with `wavesPreparedCount` prepared once and zero module cache or `WeakMap`.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | Internal test checks `wavesPreparedCount === 1`, but lacks public export tests and N vs 2N water-body query-visit counts proving O(log N) / O(1) pruning instead of O(N) scan. Instancing and GPU | inapplicable | CPU water query. Owner: Geometry implementation. Repair: add public N vs 2N water-body lookup guards.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Prepares wave dispersion components, local transforms, and `coverIndex` once per handle with zero per-frame wave rebuild and no module cache or `WeakMap`; survives appearance and mass edits and invalidates cleanly when rebuilt for water geometry/wave edits. Missing spatial index for bounded waters, public tests, and green CI confirmation. Owner: Geometry implementation. Repair: add bounded-water spatial index and public reuse/invariance tests.
   *
   * - satisfied: false
   */
  export function prepareWaterQuery(
    props: Parameters<typeof prepareWaterQueryInternal>[0],
  ): ReturnType<typeof prepareWaterQueryInternal> {
    return prepareWaterQueryInternal(props);
  }

  /**
   * Prepare region-bounded air medium and falling precipitation queries ending at walls
   * and keeping rain out under cover (#8831).
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/environment-runtime/prepareEnvironmentAir.ts` prepares static region-bounded air media, open-portal spills, ray optical-depth transmittance, and precipitation-cover queries for any enclosed region hierarchy without subject-specific rules. No public `AutoMovieGeometryEnvironment.prepareEnvironmentAir` test exists in `packages/geometry` (only internal `src/internal/environment-runtime/environmentAir.test.ts`), and engine CI run 52459461403 was red overall. Owner: Geometry implementation. Repair: fix ray-interval and overhead-cover defects below, add public tests, and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/environment-runtime/prepareEnvironmentAir.ts`. Tests: `src/internal/environment-runtime/environmentAir.test.ts` (internal import only).
   * - Demand, early exits, staging | used | Builds `regionIndex` and `spillIndex` via `collisionIndex` once; skips closed portals (`portal.open === false`) so closed doors add zero spill volumes; exits early on zero-length rays.
   * - Independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Single synchronous preparation and ray/point queries.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Exact ray-plane / ray-edge / ray-sphere split calculation and closed-form Beer-Lambert `expBinary64(-opticalDepth)`; no simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | Three concrete inefficiencies: (1) `intervalsAlongRay` calls `chooseRegionAt(activeCandidates, mid)` for every sub-interval (`O(K * S)` full region containment re-tests across K active regions and S split points) instead of tracking active enter/exit state in a single sorted-event sweep; (2) `prepareEnvironmentAir` allocates a fresh `new Set()` per region during `resolveMedium` without memoizing already-resolved parent media (`O(depth^2)` on deep `inside` chains); (3) `collectRegionRaySplits` linearly tests every polygon wall edge per extruded region without edge pruning. Preserves `inside` precedence and earliest `declarationIndex` order. Owner: Geometry implementation. Repair: memoize resolved parent media during preparation, track active regions via sweep events along the ray, and add N vs 2N interval/region work-count guards.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | `precipitationAt` hardcodes `max.y: 1e6` for overhead cover column queries (`prepareEnvironmentAir.ts:261`), silently failing to shield points under covers above `y = 1e6` m; `EPS = 1e-9` is hardcoded unscaled across `pointInBounds`, `intersectRayBox`, `uniqueSplits`, and `collectRegionRaySplits` (can miss grazing hits or merge valid tiny intervals at extreme scales); `collectRegionRaySplits` for non-extruded swept regions intersects unbounded face planes rather than bounded face polygons, creating spurious split points. Recurrences, analytic derivatives, root isolation, linear programming, block solves, approximation fits | inapplicable | Analytical ray-interval evaluation. Owner: Geometry implementation. Repair: replace `1e6` with `Infinity` (or index max Y), scale geometric tolerances, and test grazing/extreme-scale rays.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stateless factory returning caller-owned `IEnvironmentAirQuery` backed by `collisionIndex` with no module cache or `WeakMap`.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | Internal test checks `regionsVisited` staying constant when distant regions double, but lacks public export tests, inner `chooseRegionAt` midpoint-test counts, and allocation bounds. Instancing and GPU | inapplicable | CPU medium query. Owner: Geometry implementation. Repair: add public N vs 2N inner-evaluation work-count guards.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Prepares `regionIndex`, `spillIndex`, ancestor sets, and local transforms once per handle with zero module cache or `WeakMap`; survives appearance and mass edits and invalidates cleanly when rebuilt for region/portal edits. Missing public export tests and green CI verification. Owner: Geometry implementation. Repair: add public reuse/invariance tests and verify on green CI.
   *
   * - satisfied: false
   */
  export function prepareEnvironmentAir(
    props: Parameters<typeof prepareEnvironmentAirInternal>[0],
  ): ReturnType<typeof prepareEnvironmentAirInternal> {
    return prepareEnvironmentAirInternal(props);
  }

  /**
   * Hollow host ground or solid matter by named `#8812` regions, publishing stacked floor
   * layers, walls/ceilings with separate roughness, mouth loops, and thickness checks (#8838).
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/environment-runtime/prepareHollowedMatter.ts` builds stacked floor layers, rough interior wall/ceiling meshes, mouth summaries, and pairwise matter-thickness checks for any host volume and region list without subject-specific rules. No public `AutoMovieGeometryEnvironment.prepareHollowedMatter` test exists in `packages/geometry` (only internal `src/internal/environment-runtime/environmentScene.test.ts`), and engine CI run 52459461403 was red overall. Owner: Geometry implementation. Repair: fix quadratic thickness, edge-edge distance, and vertical probe defects below, add public tests, and verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/environment-runtime/prepareHollowedMatter.ts`. Tests: `src/internal/environment-runtime/environmentScene.test.ts` (internal import only).
   * - Demand, early exits, staging | unresolved | Computes O(N^2) pairwise `measureRegionSeparation(a, b)` across ALL region pairs unconditionally (lines 141-162) even when `minThicknessMeters` is undefined and regions are far apart; also re-triangulates upward-facing `"wall"` faces a second time into `floorTris` after already triangulating them into `surfaces` (lines 91-101). Owner: Geometry implementation. Repair: use `collisionIndex` broadphase expanded by `minThicknessMeters` when checking thickness faults, reuse face triangulation once per region, and evaluate demand for full pairwise `separations`.
   * - Independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Single synchronous hollowing build and floor lookup.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Deterministic closed-form bilinear grid roughness displacement and analytical barycentric triangle height sampling; no simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | Two concrete spatial costs: (1) inside `measureRegionSeparation` (lines 430-476), overlapping AABBs re-triangulate both regions from scratch per pair and run brute-force O(|trisA| * |trisB|) vertex-to-triangle distance with zero spatial pruning; (2) inside `floorAt` (lines 185-204), each candidate floor layer linearly scans EVERY triangle in `item.layer.triangles` with no per-layer 2D spatial index. Owner: Geometry implementation. Repair: pre-index floor triangles per layer (or per-triangle AABB in `collisionIndex`) and prune overlapping-region triangle pairs via BVH, proving N vs 2N triangle reads.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | Four concrete geometry defects: (1) `measureRegionSeparation` checks only vertex-to-triangle distances and omits edge-to-edge closest points! Counterexample: two skew crossing gallery walls whose closest approach lies at interior points of two skew edges report a strictly larger (unsafe) thickness than true minimum separation; (2) `floorAt` hardcodes vertical probe `[point.y - 2.0, point.y + 0.5]` (lines 178-179), silently returning `null` for any floor more than 2.0 m below or 0.5 m above `point.y`; (3) `MAX_ROUGH_SUBDIV = 24` silently caps roughness grid resolution on large faces regardless of `wavelength`, distorting amplitude/wavelength without a finding or error bound; (4) `unexpectedOpenEdges` matches `openSides` to `mouths` by centroid distance rather than topological boundary-edge correspondence, and `EPS = 1e-6` is unscaled. Owner: Geometry implementation. Repair: add segment-segment distance (or delegate to `prepareMeshDistance` / `prepareShapeLocalQuery`), parameterize or remove the hardcoded `[-2.0, +0.5]` vertical floor probe, report or adaptively refine roughness subdivision, and verify exact topological mouth edges.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stateless factory returning caller-owned `IHollowedMatter` with `layerIndex` (`collisionIndex`) and zero module cache or `WeakMap`.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | Internal test checks distant-gallery zero reads at layer granularity, but lacks public export tests, N vs 2N triangle counts inside one large rough floor, and N vs 2N pairwise thickness counts. Instancing and GPU | inapplicable | CPU hollowing query. Owner: Geometry implementation. Repair: add public N vs 2N triangle-read and pair-check work-count guards.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Prepares `layerIndex` (`collisionIndex`) over floor layers once per handle with zero module cache or `WeakMap`; survives appearance and mass edits and invalidates cleanly when rebuilt for region/roughness edits. Lacks per-layer triangle indexing, public export tests, and green CI confirmation. Owner: Geometry implementation. Repair: add per-layer triangle pruning and public reuse/invariance tests.
   *
   * - satisfied: false
   */
  export function prepareHollowedMatter(
    props: Parameters<typeof prepareHollowedMatterInternal>[0],
  ): ReturnType<typeof prepareHollowedMatterInternal> {
    return prepareHollowedMatterInternal(props);
  }

  /**
   * Validate and lower declarative `IWindow` profiles in an environment coupling
   * into explicit numeric `rows`, preserving explicit numeric tables unchanged.
   */
  export function resolveCoupling(
    coupling: Parameters<typeof resolveEnvironmentCouplingInternal>[0],
  ): ReturnType<typeof resolveEnvironmentCouplingInternal> {
    return resolveEnvironmentCouplingInternal(coupling);
  }
}
