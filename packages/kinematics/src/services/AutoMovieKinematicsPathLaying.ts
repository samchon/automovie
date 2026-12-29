import type {
  AutoMovieResolvedNumbers,
  IAutoMovieEnvironmentGroundGeometry,
  IAutoMovieMotionInterval,
  IAutoMovieRigSolid,
  IAutoMovieRigSurface,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingCourse,
  IAutoMovieStagingCourseRate,
  IAutoMovieStagingResult,
  IAutoMovieTolerance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { admitLinkWindow } from "../internal/path-laying/admitLinkWindow";
import { layWay } from "../internal/path-laying/layWay";

/** Lay a way in space before time runs along it. */
export namespace AutoMovieKinematicsPathLaying {
  /** What is asked. */
  export interface IProps {
    /** The way. */
    readonly way: IWay;

    /** Tolerance of places and attitudes. */
    readonly tolerance: IAutoMovieTolerance;
  }

  /** What the way is made from. */
  export type IWay = ICourse | IFree;

  /** A declared course. */
  export interface ICourse {
    /** The variant. */
    readonly type: "course";

    /** The course. A coordinate at a rate has no way in space. */
    readonly course: AutoMovieResolvedNumbers<
      Exclude<IAutoMovieStagingCourse, IAutoMovieStagingCourseRate>
    >;

    /** The frame that follows it as it is at the begin, in the course's frame. */
    readonly start: IEnd;

    /**
     * How many points of the declared course lie before those of `course`, because the
     * way begins at them. A finding names a point by its number in the declared course.
     *
     * @default 0
     */
    readonly skipped?: number;

    /**
     * The second of each point after the begin, in the order of the course, or
     * `null` when none is stated. It gives a stated speed at a point and a keyed
     * attitude their meaning. When time passes a point is decided by its timing. Two
     * equal places in a row are a stand between their seconds.
     */
    readonly seconds: Float64Array | null;

    /**
     * Minimum span in seconds of a timed point course. The frame stays at its last
     * place for the remaining time. Absent, the last point ends the course.
     *
     * @exclusiveMinimum 0
     */
    readonly duration?: number;

    /**
     * For a timed point course, use absolute seconds for points, attitude keys and
     * resulting parameters. Absent, the parameter is a share from zero to one.
     */
    readonly clock?: IAutoMovieMotionInterval;

    /** Surface that it lies on, in the course's frame, or `null`. */
    readonly surface: IAutoMovieRigSurface | null;

    /**
     * The solid that `surface` names, in the course's frame. Without it a
     * surface that is a solid is taken for the plane of its site.
     */
    readonly solid?: IAutoMovieRigSolid | null;

    /**
     * The second of each attitude key after the begin. Without these seconds a key
     * lies at the point that names the same moment. Unmatched keys lie evenly between
     * their neighbours.
     */
    readonly keys?: Float64Array | null;

    /**
     * Point index or endpoint sharing each attitude key's resolved moment, or
     * `null` for an unmatched key. Used only without key seconds. Absent, point
     * and key references are matched as written.
     */
    readonly keyPoints?: readonly (number | "begin" | "end" | null)[];

    /** Heights that it follows, or `null` when its own rise decides. */
    readonly heights: IHeights | null;
  }

  /** The grounds under a way, as a body of some length feels them. */
  export interface IHeights {
    /**
     * The grounds, such as a road beside a field. Where two of them lie over each other,
     * the earlier one is met.
     *
     * @minItems 1
     */
    readonly grounds: readonly IAutoMovieEnvironmentGroundGeometry[];

    /**
     * Metres along the way on which the body stands, between its outermost contacts. It
     * bridges a form of the ground that is shorter.
     *
     * @exclusiveMinimum 0
     */
    readonly span: number;
  }

  /** The way of a free end from one place to another. */
  export interface IFree {
    /** The variant. */
    readonly type: "free";

    /** Where it leaves. */
    readonly from: IEnd;

    /** Where it arrives. */
    readonly to: IEnd;

    /** Seconds from one to the other, or `null` when they are not known. */
    readonly seconds: number | null;

    /** Direction and distance by which it first leaves straight, or `null`. */
    readonly leaves: IClear | null;

    /** Direction and distance by which it last arrives straight, or `null`. */
    readonly arrives: IClear | null;
  }

  /** The state at one end of a way. */
  export interface IEnd {
    /** Place and attitude. */
    readonly at: IAutoMovieRigidTransform;

    /** Unit direction of travel there, or `null` when it is at rest or free. */
    readonly along: IAutoMovieVector3 | null;

    /**
     * Change of that direction for each metre, or `null` for none. A way that
     * starts out of a motion takes over its bend.
     */
    readonly bend: IAutoMovieVector3 | null;

    /**
     * Metres per second there, or `null` when it is at rest or not known. A free
     * way whose seconds are known takes it over.
     */
    readonly rate: IAutoMovieVector3 | null;
  }

  /** A straight piece at an end. */
  export interface IClear {
    /** Unit direction. */
    readonly direction: IAutoMovieVector3;

    /** Metres. */
    readonly distance: number;
  }

  /** The way as curves over its own parameter from 0 to 1. */
  export interface ILaid {
    /** Place over the parameter, with continuous direction and bend. */
    readonly place: IAutoMovieStagedCurve;

    /** Attitude over the parameter, or `null` when nothing is asked of it. */
    readonly attitude: IAutoMovieStagedCurve | null;

    /**
     * Whether the parameter is already the share of the time, so that nothing is
     * eased twice. True for a free way whose seconds are known.
     */
    readonly even: boolean;

    /** Metres of the whole way. */
    readonly length: number;

    /** Metres from the begin at each knot of `place`. */
    readonly metres: Float64Array;

    /** Parameter of each declared point, in the order of the course. */
    readonly passes: Float64Array;

    /** Parameters of corners, at which a pace has to rest. */
    readonly corners: Float64Array;

    /** Greatest distance from a declared point, metres. */
    readonly farthest: number;
  }

  /**
   * Find the shape of a way without any time.
   *
   * It passes every declared point within its rounding, on the surface where one
   * carries it, and there by the shortest way. Direction, bend and attitude are
   * continuous from begin to end, except at a corner. There the way stands over a
   * stretch of its parameter while a frame that follows it turns. It begins with the
   * direction and the bend that are there, so that a new way continues a motion
   * instead of kinking it. Over a ground it keeps the height that it has at the
   * begin. A way for a free end is eased from place to place, and its straight pieces lift
   * it over what they clear.
   *
   * A bank that balances weight and turning depends on the speed. It is returned
   * upright here and is added when time runs along the way.
   *
   * Neighbours at one place are one point of the way, which has two moments.
   *
   * What contradicts itself or cannot be met is told beside the nearest way:
   *
   * - Points and keys are passed in the order of their moments. One without a moment of
   *   its own, and a piece without a length, is left out.
   * - Where two ways around are as short, the way turns to the left. This holds for a
   *   first point behind the begin, for opposite places on a ball and for half a turn
   *   between two keys.
   * - A surface that does not unroll is taken for the plane of its site, a place outside
   *   of a border is passed all the same, and the first ground goes on by its own rule where none is.
   * - A tolerance of 0 becomes that of the engine, and one that asks for too much is
   *   met as nearly as the most pieces allow.
   * - When an interval is too short to store a point spline's cubic, quadratic
   *   pieces can preserve its endpoint velocities within the distance tolerance.
   *   A warning names the possible change of bend. An unrepresentable curve
   *   gives an error and no way.
   * - A course on which nothing leads away from the begin is a way that stands: its length
   *   is 0 and all points are passed at 1.
   *
   * The cost grows with the points and the pieces, and over a ground with the length of the
   * way over that of the body.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/path-laying/layWay.ts` dispatching to `layFreeEnd`, `layPoints`, `layRoute`, `laySurface`, `followHeights`, `keyTurns`, `findCorners`, `openCorners`, `turnAlong`, and `measureWay`. General across any frame/course/surface/ground declaration with no subject knowledge, delegating static ground/surface math to `@automovie/geometry` and isolating invalid tolerances or unrepresentable intervals into typed findings.
   *
   * Gap: HEAD has no full green Engine CI run (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red) and `layWay` has redundant typed-array copies and no work-count guard tests. Owner: Kinematics (`path-laying`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `layWay.ts`:
   * - Demand and early exits | used | Returns immediately on `way.type === "free"`, binary64 coefficient overflow (`overflowsBinary64`), `attitude.type === "free"` (skipping `findCorners`, `openCorners`, `turnAlong`), and `attitude.type === "keyed"`.
   * - Staging, independent groups, shared results and proofs | used | Lays spatial geometry once over parameter `[0, 1]` before timing/playback, producing arc-length table `metres` and corner parameters once.
   * - Cancellation and backpressure | inapplicable | Synchronous single-path geometric construction.
   * - Declared motion, closed forms, solving unknowns, simulation | used | Uses closed-form cubic/clothoid/Bloss/free-end easing and geodesic unrolling (`layRoute`, `laySurface`, `layFreeEnd`) and tridiagonal/banded spline solves (`layPoints`) without physics simulation.
   * - Copy avoidance | unresolved | Counterexample: `layWay.ts` lines 113, 119, 250 call `curveOf(place)` up to three times (allocating fresh `Float64Array.from(times)` and `Float64Array.from(coefficients)` each time), and `turnInPassing` lines 224-233 unpack typed arrays into JS arrays `[...attitude.times]`, `[...attitude.coefficients]` and repack back to `Float64Array`. Owner: Kinematics (`path-laying`). Repair: construct the `Float64Array` curve once and let `remapPart` operate directly on typed arrays.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, stable order | used | Flat piecewise cubic representation preserving declared point/key order; mesh packing/symmetry/shared topology/selective detail are inapplicable.
   * - Simplify inner calculations (algebra, recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, block solves, shared factors, stopping at tolerance) | used | Evaluates spline derivatives analytically, checks binary64 overflow directly, and fits curve pieces to `tolerance.distance` / `tolerance.angle`; linear programming and root isolation are inapplicable.
   * - Bound approximation error (direct extrema, adaptive subdivision, interpolation, polynomial/rational fits, least squares, minimax, fitted bounds, discontinuities, exact fallback) | used | Preserves corners as explicit discontinuities (`openCorners` / `turnInPassing`), checks arc-length integration (`measureWay`) and spline rounding within declared tolerance, and reports `undecided` on unrepresentable intervals (`AutoMovieKinematicsPathLaying.test.ts#a short excursion smaller than a position step cannot certify the distance budget`, `#a clock too short even for finite acceleration gives a finding`).
   * - Final error check | used | Reports `farthest` distance from declared points and checks scale invariance and formulas across `AutoMovieKinematicsPathLaying.test.ts`, though without a single explicit 0.5 deg / 0.5% spatial boundary guard on remapped `turnInPassing` attitudes.
   * - Reuse (primitives, indexes, tables, prepared readers, no global caches) | used | Stateless pure pass delegating math to `@automovie/geometry`; no module-level cache or `WeakMap`.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | Zero work-count guards in `AutoMovieKinematicsPathLaying.test.ts` bound N vs 2N point/piece scaling, ground-height probe counts, allocations, or prove zero corner/attitude work for `attitude.type === "free"` vs demanded control; instancing and GPU are inapplicable. Owner: Kinematics (`path-laying`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Pre-compiles spatial path cubics, arc-length `metres` and corner parameters once before timing and playback with no global cache. Unsatisfied because `layWay` duplicates `Float64Array` copies across `curveOf`/`turnInPassing`, lacks work-count guards, and HEAD has no full green Engine CI run. Owner: Kinematics (`path-laying`).
   *
   * - satisfied: false
   */
  export function lay(
    props: IProps,
  ): IAutoMovieStagingResult<ILaid, ILaid | null> {
    return layWay(props);
  }

  /** Inputs for continuous link crossing admissibility (#8813). */
  export type ILinkAdmissionProps = admitLinkWindow.IProps;

  /** Three-valued continuous link crossing verdict (`"open"`, `"undecided"`, or `"refused"`). */
  export type LinkAdmissionVerdict = admitLinkWindow.Verdict;

  /** Continuous crossing admission result retaining longest certain and possible spans (#8813). */
  export type ILinkAdmissionResult = admitLinkWindow.IResult;

  /**
   * Compute continuous three-valued crossing admissibility (`"open"`, `"undecided"`, or `"refused"`)
   * inside a domain after intersecting reach/control spans and complementing proven blocked and
   * undecided bracket spans, retaining longest certain and possible spans before duration filtering (#8813).
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/path-laying/admitLinkWindow.ts`. General interval-algebra pass over continuous reach, control, blocked, and undecided spans with zero timestamp sampling and no subject-specific logic; fails closed to `REFUSED` on non-finite domains, negative crossing durations, or corrupt blocked intervals.
   *
   * Gap: no public unit test in `src/services/AutoMovieKinematicsPathLaying.test.ts` exercises `AutoMovieKinematicsPathLaying.admitLink` directly, and HEAD has no full green Engine CI run (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red). Owner: Kinematics (`path-laying`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `admitLinkWindow.ts`:
   * - Demand and early exits | used | Returns frozen `REFUSED` immediately on invalid `domain`/`crossingSeconds`, non-finite `blocked`, or empty `possibleAvailable`; skips `undecided` merge when `undecided.length === 0 && possibleOpen === undefined`.
   * - Shared results and proofs, copy avoidance | unresolved | Counterexample: `admitLinkWindow.ts` lines 74-77 re-run `clipAndMerge([...blocked, ...undecided], domain)` (allocating a combined copy and re-sorting `O((b+u) log(b+u))`) even though `mergedBlocked` and `mergedUndecided` are already sorted, clipped and disjoint and can be merged in `O(b + u)` linear time. Similarly lines 44-47 re-sort `open` inside `possibleAvailable` instead of linear-merging `certainAvailable` with clipped `possibleOpen`. Owner: Kinematics (`path-laying`).
   * - Staging, independent groups, cancellation and backpressure | inapplicable | Pure synchronous interval-set pass on one link domain.
   * - Declared motion, closed forms, solving unknowns, simulation | used | Exact closed-form endpoint sweep over continuous intervals with zero timestamp sampling, iterative solving, or simulation.
   * - Pruning, active traversal, flat expressions, stable order | used | Clipped sorted disjoint interval arrays in ascending chronological order with exact earliest start selection.
   * - Packing, symmetry, repetition, shared topology, selective detail, inner calculation simplifications, approximation methods | inapplicable | Exact interval union/subtraction algebra with no numerical approximation or iterative solver.
   * - Final error check | unresolved | Exact inclusive duration boundary `end - start >= crossingSeconds` and three-valued fail-closed semantics are implemented, but no public `AutoMovieKinematicsPathLaying.test.ts` case verifies `admitLink` boundary outcomes (`<`, `===`, `>` `crossingSeconds`, corrupt bounds, undecided bracket selection). Owner: Kinematics (`path-laying`).
   * - Reuse (no global caches) | used | Stateless pure function reusing only frozen constant `REFUSED`; no global cache or `WeakMap`.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | No work-count guard tests N vs 2N interval sweep scaling or zero-sampling proof vs a timestamp-sampled control; instancing and GPU are inapplicable. Owner: Kinematics (`path-laying`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless pre-playback interval admissibility pass returning immutable continuous spans without global caches so playback performs zero crossing searches. Unsatisfied because redundant re-sorts occur in `certainSpans`/`possibleAvailable`, public unit and work-count tests for `admitLink` are absent, and HEAD has no full green Engine CI run. Owner: Kinematics (`path-laying`).
   *
   * - satisfied: false
   */
  export function admitLink(
    props: ILinkAdmissionProps,
  ): ILinkAdmissionResult {
    return admitLinkWindow(props);
  }
}
