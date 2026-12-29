import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieStagedBody,
  IAutoMovieStagedSample,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placeRolling } from "../internal/surface-rolling/placeRolling";
import { prepareTouching } from "../internal/surface-rolling/prepareTouching";
import { readRolling } from "../internal/surface-rolling/readRolling";
import { rollBody } from "../internal/surface-rolling/rollBody";

/** Roll round surfaces over the ones that they touch, flat or round. */
export namespace AutoMovieKinematicsSurfaceRolling {
  /** A relation, and what of the rigs is stated already. */
  export interface IAsked {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** Number of a statement. */
    readonly statement: number;

    /** Coordinates whose movement something else states while the relation holds. */
    readonly stated: readonly IStated[];
  }

  /** A coordinate of a body. */
  export interface IStated {
    /** Number of the body. */
    readonly body: number;

    /** Number of the coordinate in its rig. */
    readonly coordinate: number;
  }

  /** What a relation may turn. */
  export interface IRolling {
    /** Number of the body of the round side, -1 for the world. */
    readonly body: number;

    /** Number of the body of the other side, over which it rolls, -1 for the world. */
    readonly flat: number;

    /**
     * Coordinates of the round side's rig that nothing states and that can move with its
     * rolling, rising: the one that turns it, the one that steers it, and all that a coupling
     * ties to them.
     */
    readonly coordinates: Int32Array;

    /** Whether the turn of the round side about its axle is stated, so that it leads its way. */
    readonly driven: boolean;

    /**
     * Whether one of these coordinates has the touch under its axis. The round side then goes
     * wherever its axis goes, and tells its body no heading.
     */
    readonly steers: boolean;

    /** Whether the relation lets the round side turn about the normal. */
    readonly heads: boolean;

    /** Whether the round side can roll only with its whole body, as a ball without joints does. */
    readonly tumbles: boolean;
  }

  /** One body whose movement follows from what rolls on it. */
  export interface ILed {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The movement of all bodies, that of this one without its rolling. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /** Number of the body. */
    readonly body: number;

    /** The relations that move it, at least one. */
    readonly leads: readonly ILead[];

    /** Where a later statement takes something over that rolling has moved. */
    readonly taken: readonly ITaken[];
  }

  /** A relation, and what of the body follows from it for a time. */
  export interface ILead {
    /** Its number. */
    readonly statement: number;

    /** Seconds within the relation. */
    readonly interval: IAutoMovieMotionInterval;

    /** Coordinates of the body that nothing states, as they were read. */
    readonly coordinates: Int32Array;

    /** Whether the root goes where the rolling leads it. */
    readonly shifts: boolean;

    /** Whether the root turns as the rolling asks: about the normal, and with a round side that has no joint of its own. */
    readonly turns: boolean;

    /** The point of the root that something else holds or leads, metres in its axes, or `null` for its origin. */
    readonly pivot: IAutoMovieVector3 | null;
  }

  /** The begin of a statement that states a part of a body. */
  export interface ITaken {
    /** Number of the coordinate, or -1 for the root. */
    readonly coordinate: number;

    /** Its second. */
    readonly second: number;

    /**
     * States that the statement goes on from the value that is there, as a rate does. All that
     * rolling has brought until then stays, so nothing jumps. Absent, the statement states a
     * value, and only whole turns stay. For the root it counts for nothing.
     */
    readonly goesOn?: true;
  }

  /** What rolling adds to a body. */
  export interface IRolled {
    /** Differences from the movement, each with either a root or coordinates. */
    readonly corrections: readonly IAutoMovieResolvedPieces[];
  }

  /** A round side at one second. */
  export interface IPlace {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The movement of both sides and of what holds them. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /** Number of a relation with `meet: "surfaces"`, one side of which is round. */
    readonly statement: number;

    /** The second. */
    readonly second: number;

    /** From which side a change at that second is read. */
    readonly side: AutoMovieCompilerSide;
  }

  /** Two sides of a played motion that touch. */
  export interface ITouch {
    /** The bodies of the motion. */
    readonly bodies: readonly Pick<IAutoMovieStagedBody, "rig">[];

    /** The first frame of the relation. */
    readonly a: IAutoMovieResolvedFrame;

    /** Its second frame. */
    readonly b: IAutoMovieResolvedFrame;

    /** Speed below which nothing is heard to move, metres per second. */
    readonly still: number;
  }

  /** How two sides that touch pass each other. */
  export interface ITouching {
    /**
     * `holds` where nothing moves at the touch, `rolls` where the place of touch travels over
     * both sides without a slip, and `slides` where one passes the other.
     */
    readonly state: "holds" | "rolls" | "slides";

    /** The place of touch in the world, metres. */
    readonly point: IAutoMovieVector3;

    /** How fast the sides pass each other there, metres per second. */
    readonly slip: number;

    /** How fast the place of touch travels over each side, metres per second. */
    readonly along: readonly [a: number, b: number];
  }

  /**
   * Tell which coordinates a relation may turn.
   *
   * It reads the rig and the relation, and no movement. `null` says that nothing in the
   * statement rolls: both sides are flat, or it leaves both directions of the plane open.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/surface-rolling/readRolling.ts` via `readRoller` and `openCoordinates`. Derives spin, steer, heading and tumble degrees of freedom strictly from rig surfaces, joint axes, couplings and `stated` exclusions without reading movement curves, subject names or `@automovie/human`. Returns `null` when nothing rolls and an ordered `unsupported` finding when a site is not on a link.
   *
   * Gap: latest full Engine CI run `52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red (3/6334 Kinematics failures) and HEAD has no full green run covering `src/services/AutoMovieKinematicsSurfaceRolling.test.ts`. Owner: Kinematics CI verification.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `readRolling.ts`:
   * - Demand and early exits | used | Skips all movement/curve evaluation; exits immediately on non-rolling `readRoller === null`, unsupported string error, or world-fixed `round.body < 0`.
   * - Staging, shared results and proofs | unresolved | Callers (`rollBody` and staging planners) re-invoke `readRoller(staging, statement)` independently instead of receiving a shared prepared `IRoller` descriptor; owner: Kinematics (`surface-rolling`).
   * - Independent groups, cancellation and backpressure | inapplicable | Single-statement synchronous descriptor query with no multi-body coupling or async stream.
   * - Declared motion and closed forms | used | Identifies spin/steer axes and trail analytically from rig surface geometry and joint axes without search or simulation.
   * - Solving remaining unknowns and simulation | inapplicable | Classification only; no unknown solve or physics simulation runs.
   * - Pruning, active traversal, stable order | used | Filters `stated` to `round.body` and traverses only coupled coordinates of `[spin, steer]` in ascending index order.
   * - Copy avoidance, packing, symmetry, repetition, shared topology, selective detail, flat expressions | unresolved | `stated.filter(...).map(...)` and `Int32Array.from(coordinates)` allocate temporary arrays per call; geometry representation methods are inapplicable to descriptor extraction.
   * - Algebra, recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, block solves, shared factors, stopping at tolerance | inapplicable | Pure kinematic topology classification with one threshold comparison `trail <= staging.staging.tolerance.distance`.
   * - Approximation methods (direct extrema, adaptive subdivision, interpolation, polynomial/rational fits, least squares, minimax, fitted bounds, discontinuities, exact fallback) | inapplicable | Exact discrete topology and axis classification; no function approximation.
   * - Final error check | used | Checks `trail <= staging.staging.tolerance.distance` directly on declared distance tolerance (`src/services/AutoMovieKinematicsSurfaceRolling.test.ts#read, roll, slip and place stay scale-invariant across small and large wheel radii and orientations`).
   * - Reuse (primitives, indexes, tables, prepared readers, invalidation, no global caches) | used | Stateless pure function with no module-level cache or `WeakMap`; delegates geometry math to `@automovie/geometry`.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | No work-count guard or N vs 2N control in `AutoMovieKinematicsSurfaceRolling.test.ts` bounds `readRoller`/`openCoordinates` calls or allocations vs an unoptimized control; instancing and GPU are inapplicable to scalar topology classification. Owner: Kinematics (`surface-rolling`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Pure pre-playback classification over rig and statement declarations (`readRolling.ts`) with zero runtime playback queries and no global cache. Unsatisfied because `rollBody` re-runs `readRoller` instead of reusing the classified `IRoller`, no edit-invalidation/reuse control exists, and no full green Engine CI run certifies HEAD. Owner: Kinematics (`surface-rolling`).
   *
   * - satisfied: false
   */
  export function read(
    props: IAsked,
  ): IAutoMovieStagingResult<IRolling | null> {
    return readRolling(props);
  }

  /**
   * Move one body with what rolls on it.
   *
   * Each round side turns by its way over its radius, with whole turns. One whose turn is
   * stated leads its axle, a wheel that a gear ties to others turns them along, and a ball
   * turns about the axis square to its way. A trailer is drawn by its hitch and a caster by its
   * axis, both by the way over the length that trails, and an axle over its touch heads along
   * its way. Nothing is searched, and no system of equations is solved.
   *
   * It names no kind of body: they differ in their surfaces and joints alone. Where one turn
   * serves several touches each counts by its lever, and what they exclude is left as slip.
   * Behind its last touch a turn goes on with the rate that it had until a statement takes it
   * over. The cost is two sweeps of the body for each thirtieth of a second.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/surface-rolling/rollBody.ts` calling `listRollSections`, `rollingCuts`, `prepareRollSection`, `walkRolling`, and `writeRolled`. General across any rig via surface geometry and joint axes without subject knowledge or `@automovie/human`. Early-exits with empty corrections when no body pieces or valid rolling leads exist.
   *
   * Gap: no full green Engine CI run verifies HEAD (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red with 3/6334 Kinematics failures), and `walkRolling.ts` drives stepping from fixed `AutoMovieGeometryMotionSampling.FRAME_STEP` (`1/30 s`) rather than motion and tolerance alone. Owner: Kinematics (`surface-rolling`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `rollBody.ts` and `walkRolling.ts`:
   * - Demand and early exits | used | Exits early when `entries.length === 0 || leads.length === 0` or after final root release with `led.size === 0`; tracks only `led` coordinates for curve knots and continuity checks.
   * - Staging and adaptive subdivision | unresolved | Counterexample: `walkRolling.ts` lines 78-82 pre-splits every cut interval into `Math.max(2, Math.ceil((end - start) / FRAME_STEP))` fixed `1/30 s` steps before checking `turnBudget`, forcing 300+ RK2 steps (600+ body sweeps) on a 10 s constant-velocity or stationary rolling span instead of deriving step size from motion curvature and tolerance. Owner: Kinematics (`surface-rolling`). Repair: remove the fixed `1/30 s` floor and step adaptively from `turnBudget` plus rate/acceleration error bounds, with closed-form integration on constant-velocity/rest spans.
   * - Independent groups, shared results and proofs | unresolved | `rollBody.ts` re-calls `readRoller` per lead despite prior classification and repeats `entries.find(...)` linearly per interior knot in `isEntrySmooth`. Owner: Kinematics (`surface-rolling`).
   * - Cancellation and backpressure | inapplicable | Synchronous single-body compilation pass with no async stream or consumer backpressure.
   * - Declared motion, closed forms, solving unknowns, simulation | unresolved | Uses Ralston RK2 numerical integration (`walkRolling.ts`) with no closed-form fast path for straight constant-speed or rest rolling spans, even though pure rolling on a straight segment has an exact linear `distance / radius` closed form; avoids force simulation and iterative IK solve. Owner: Kinematics (`surface-rolling`).
   * - Copy avoidance, packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, stable order | unresolved | `walkRolling.ts` allocates `state.slice()` in `view()` for every recorded sample and in heading settlement; preserves deterministic section and statement order; geometry packing/symmetry/shared topology/selective detail are inapplicable. Owner: Kinematics (`surface-rolling`).
   * - Simplify inner calculations (algebra, recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, block solves, shared factors, stopping at tolerance) | used | `slopeRows.ts` uses analytic linear kinematic rolling relations and bounded `SETTLES` heading alignment, with `turnBudget` scaling RK2 step turn by `sqrt(3 * budget * (pi/2) / estTotalTurn)` and `MAX_ADAPTIVE_SPLITS = 10` halvings; linear programming and root isolation are inapplicable.
   * - Bound approximation error (direct extrema, interpolation, polynomial/rational fits, least squares, minimax, fitted bounds, discontinuities, exact fallback) | used | Splits at `cuts` (piece edges, discontinuities, `mustSplit`) preserving C1 smoothness checks via `isEntrySmooth`, allocates half the caller's rotation/rim budget to RK2 integration (`turn^2 / 6` bound) and half to `writeRolled` cubic fitting (`fitCurve`); rational/minimax fits are rejected as cubic spline representation is required by `IAutoMovieStagedCurve`.
   * - Final error check | unresolved | `AutoMovieKinematicsSurfaceRolling.test.ts` checks scale invariance, C1 smoothness and wheel/ball/trailer formulas, but lacks boundary tests just below/at/above the 0.5 deg rotation and 0.5% rim displacement limits on multi-turn RK2+cubic outputs. Owner: Kinematics (`surface-rolling`).
   * - Reuse (primitives, indexes, tables, prepared readers, owners/keys/lifetimes/invalidation/release, incremental edits/undo, no global caches) | used | Stateless per-call preparation via `prepareRollSection`; no global cache or `WeakMap`; delegates vector/quaternion math to `@automovie/geometry`. Incremental edit reuse belongs to staging callers.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, distinct inputs, iterations, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | Zero work-count guards exist in `AutoMovieKinematicsSurfaceRolling.test.ts` bounding `look()` sweeps, RK2 steps, allocations, or N vs 2N duration scaling against a `1/30 s` unoptimized control; instancing and GPU are inapplicable. Owner: Kinematics (`surface-rolling`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * `rollBody` compiles rolling corrections into piecewise cubic `IAutoMovieResolvedPieces` once before playback so downstream playback readers evaluate cubics without rolling integration. Unsatisfied because `walkRolling` over-steps at fixed `1/30 s` (`FRAME_STEP`), lacks work-count and edit-reuse proofs, and HEAD has no full green Engine CI run. Owner: Kinematics (`surface-rolling`).
   *
   * - satisfied: false
   */
  export function roll(props: ILed): IAutoMovieStagingResult<IRolled, IRolled> {
    return rollBody(props);
  }

  /**
   * Place the round side of a relation from its other side at one second, or give `null` where
   * the movement is not known or nothing in the relation rolls. Its slip is not added up.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/surface-rolling/placeRolling.ts` via `seePair`, `placeRound`, and `@automovie/geometry` SE(3) vector/quaternion transforms. Derives placement strictly from rig surfaces and piece curves with no subject-specific logic.
   *
   * Gap: HEAD has no full green Engine CI run (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red with 3/6334 Kinematics failures), and `place` re-discovers pair topology on every call without a prepared reader path. Owner: Kinematics (`surface-rolling`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `placeRolling.ts`:
   * - Demand and early exits | used | Exits with `null` immediately if `seePair` finds no rolling pair or `placeRound` reports a missing placement.
   * - Staging, shared results and proofs, reuse of prepared readers | unresolved | Counterexample: `placeRolling.ts` lines 29-38 calls `seePair(staging, frames[0], frames[1])` and `placeRound(staging, pieces, pair, second, side)` from scratch on every queried second, repeating pair discovery and piece filtering instead of using a prepared reader when queried across multiple instants. Owner: Kinematics (`surface-rolling`).
   * - Independent groups, cancellation and backpressure | inapplicable | Single-instant synchronous query.
   * - Declared motion and closed forms | used | Direct SE(3) closed-form rigid offset subtraction `position - rotateVector(rotation, pair.pivot)` without iterative solve or simulation.
   * - Solving unknowns and simulation | inapplicable | Closed-form rigid transform evaluation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | inapplicable | Single rigid-transform result; no collection traversal or mesh representation.
   * - Simplify inner calculations (algebra, recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, block solves, shared factors, stopping at tolerance) | inapplicable | Direct closed-form `SE(3)` composition.
   * - Bound approximation error (direct extrema, adaptive subdivision, interpolation, polynomial/rational fits, least squares, minimax, fitted bounds, discontinuities, exact fallback) | inapplicable | Exact evaluation of existing staged curves at one requested `(second, side)`.
   * - Final error check | used | Exact rigid transform composition checked across scales and orientations in `AutoMovieKinematicsSurfaceRolling.test.ts#read, roll, slip and place stay scale-invariant across small and large wheel radii and orientations`.
   * - Reuse (primitives, no global caches) | used | Uses `AutoMovieGeometryVector3.subtract` and `AutoMovieGeometryQuaternion.rotateVector` directly with no module-level cache or `WeakMap`.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | No work-count guard in `AutoMovieKinematicsSurfaceRolling.test.ts` bounds repeated-instant work or proves zero redundant pair discovery; instancing and GPU are inapplicable. Owner: Kinematics (`surface-rolling`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * `placeRolling` is stateless with no global cache, but re-runs `seePair` and piece lookup on every call rather than offering or reusing a prepared reader across multi-time reads, lacks work-count guards, and has no full green Engine CI proof on HEAD. Owner: Kinematics (`surface-rolling`).
   *
   * - satisfied: false
   */
  export function place(props: IPlace): IAutoMovieRigidTransform | null {
    return placeRolling(props);
  }

  /**
   * Prepare to tell whether two sides that touch hold, roll or slide at a second of a played
   * motion, and how fast, as a sound needs it.
   *
   * Their surfaces are prepared here. What is given back takes the state of all bodies at a second,
   * read with rates. It costs one or two readings of the touch and is asked only where something is
   * to be heard. The force between both is that of the relation in the motion. There is no value where
   * a body does not exist, the sample has no rates, or no link and no loose part carries a side.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/surface-rolling/prepareTouching.ts` via `pairSurfaces`, `anchorFrame`, `meetRound`, `placeSeenFrom`, and `placeCarried`. General across link-link and link-loose pairs from rig surfaces alone, returning typed `missing` findings when a body is absent, lacks rates, or both sides are loose.
   *
   * Gap: HEAD has no full green Engine CI run (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red with 3/6334 Kinematics failures), and both round-surface velocity and loose-point nearest search contain unresolved optimization gaps. Owner: Kinematics (`surface-rolling`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `prepareTouching.ts`:
   * - Demand, early exits and staging | used | Classifies loose/link roles and calls `anchorFrame` and `pairSurfaces` once in `prepareTouching`; returns constant error closures immediately when both sides are loose or an anchor is missing.
   * - Independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Single-pair synchronous reader with no multi-body solve or async stream.
   * - Declared motion, closed forms, solving unknowns, simulation | used | Uses closed-form rigid contact-point velocity `v + omega x r` (`speedAt`) for flat link-link contact without solving or simulation.
   * - Analytic derivatives vs finite differences | unresolved | Counterexample: `prepareTouching.ts` lines 39 and 167-182 compute contact-point migration velocity `runs` for round surfaces by forward finite difference with hardcoded `MOMENT = 1 / 1000` s (`meetRound(touch, over, later)`), doubling `meetRound` calls per read and introducing `O(MOMENT)` truncation error at high angular speed instead of analytic Montana contact velocity. Owner: Kinematics (`surface-rolling`). Repair: derive exact analytic contact-point migration velocity on cylinder/sphere/capsule pairs and remove `MOMENT` finite differencing.
   * - Pruning, active traversal, copy avoidance, memory layout | unresolved | Counterexample: `prepareTouching.ts` lines 236-243 (`passLoose`) perform an `O(V)` full scan over all vertices of `state.loose[part]` allocating a new `{ x, y, z }` object per vertex on every read, with no spatial pruning or zero-copy typed-array distance loop. Owner: Kinematics (`surface-rolling`). Repair: avoid per-vertex object allocation and use squared-distance scan or a prepared geometry spatial index when vertex count warrants it.
   * - Packing, symmetry, repetition, shared topology, selective detail, flat expressions, stable order | inapplicable | Single-pair point-velocity query; preserves deterministic `[a, b]` ordering.
   * - Feasible ranges, bounded search, root isolation, linear programming, block solves, shared factors, stopping at tolerance | inapplicable | Single-sample velocity classification against caller `still` threshold; no search or system solve.
   * - Bound approximation error (direct extrema, adaptive subdivision, interpolation, polynomial/rational fits, least squares, minimax, fitted bounds, discontinuities, exact fallback) | unresolved | Finite-difference step `MOMENT = 1e-3` has no error bound derived from angular acceleration or curvature and no exact fallback. Owner: Kinematics (`surface-rolling`).
   * - Final error check | unresolved | `AutoMovieKinematicsSurfaceRolling.test.ts` checks hold/roll/slide states and wheel-on-ball slip, but does not test finite-difference error at high angular acceleration or `still` boundary precision. Owner: Kinematics (`surface-rolling`).
   * - Reuse (shared primitives, prepared readers, owners/keys/lifetimes/invalidation/release, no global caches) | used | Prepares `pairSurfaces` once in closure owned by caller with zero global cache or `WeakMap`; delegates vector/quaternion operations to `@automovie/geometry`.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, distinct inputs, iterations, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | No work-count guard in `AutoMovieKinematicsSurfaceRolling.test.ts` verifies zero repeated `pairSurfaces` calls across reads, bounds `passLoose` allocations or N vs 2N vertex scaling; instancing and GPU are inapplicable. Owner: Kinematics (`surface-rolling`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Prepares surface pairing and anchor frames once before playback (`prepareTouching.ts`), serving repeated sample reads without re-pairing and holding no global cache. Unsatisfied because round contact velocity uses a `1e-3` s finite difference doubling `meetRound` calls, `passLoose` allocates per-vertex objects in an `O(V)` scan per read, work-count controls are missing, and HEAD has no full green Engine CI run. Owner: Kinematics (`surface-rolling`).
   *
   * - satisfied: false
   */
  export function prepareTouch(
    props: ITouch,
  ): (
    sample: IAutoMovieStagedSample,
  ) => IAutoMovieStagingResult<ITouching, null> {
    return prepareTouching(props);
  }
}
