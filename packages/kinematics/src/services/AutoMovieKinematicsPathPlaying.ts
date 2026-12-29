import type {
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieTolerance,
} from "@automovie/interface";

import { playWay } from "../internal/path-playing/playWay";

/** Put a way and its timing together. */
export namespace AutoMovieKinematicsPathPlaying {
  /** What is asked. */
  export interface IProps {
    /** Place over the way's own parameter from 0 to 1. */
    readonly place: IAutoMovieStagedCurve;

    /** Attitude over the parameter, or `null`. */
    readonly attitude: IAutoMovieStagedCurve | null;

    /**
     * Degrees to the left between the way and the frame over the seconds since the
     * begin, or `null` for none. It turns the attitude about the way's up direction.
     */
    readonly heading: IAutoMovieStagedCurve | null;

    /**
     * Degrees about the forward axis over the seconds since the begin, the lean that
     * balances weight and turning, or `null` for none. It follows the heading.
     */
    readonly bank: IAutoMovieStagedCurve | IBalanced | null;

    /**
     * Whether the frame also turns onto its support, by the least turn from up to the direction
     * of its acceleration less gravity, or `null` when it does not. It counts in the axes in which
     * the way is stated, whose Y is up, and comes before heading and bank. It holds a balanced
     * bank, which is left out beside it. Without fall the frame points along its acceleration.
     */
    readonly balance: IBalanced | null;

    /** The parameter over the seconds since the begin. */
    readonly progress: IAutoMovieStagedCurve;

    /** The second at which it begins. */
    readonly begin: number;

    /** Greatest error of a place and of an attitude. */
    readonly tolerance: IAutoMovieTolerance;
  }

  /** A frame whose weight and movement press straight into its support. */
  export interface IBalanced {
    /** The variant. */
    readonly type: "balanced";

    /**
     * Acceleration of free fall, metres per second squared.
     *
     * @minimum 0
     */
    readonly fall: number;
  }

  /** The way over time. */
  export interface IPlayed {
    /** Place over seconds. */
    readonly place: IAutoMovieStagedCurve;

    /** Attitude over seconds, or `null`. */
    readonly attitude: IAutoMovieStagedCurve | null;

    /**
     * Greatest speed at which the bank changes, degrees per second, or `null` without a
     * bank. A way whose bank has a limit takes longer when this is above it.
     */
    readonly roll: number | null;

    /** Greatest error, proven over the whole time. */
    readonly error: Pick<IAutoMovieTolerance, "distance" | "angle">;
  }

  /**
   * Write a way that is passed in a certain time as cubics of the seconds.
   *
   * A cubic of a cubic is none, so the answer is an approximation with a stated
   * bound. It meets place and speed exactly at the seconds at which either curve
   * has a knot, and between them it adds as many pieces as the tolerance needs.
   *
   * The forward axis is the one along which the frame first moves, and it stays that
   * of the frame when the way goes on backward. A balanced lean is about the direction
   * of travel, whatever way the frame faces, and leaves out how the way bends up and down and how
   * it gains speed. A `balance` counts both.
   *
   * Playback then evaluates one curve and no second one behind it. It reads no rig.
   *
   * What cannot be played as it is asked is told beside the way:
   *
   * - A progress that passes an end of the way rests there.
   * - A heading or a bank is left out where the way has no attitude or no level direction,
   *   and stays as it is outside of its own seconds.
   * - Where the bend jumps a balanced lean takes half of its jump before that second and
   *   half behind it. Where the way goes straight up it goes over to the next known lean.
   * - Where the acceleration jumps a balanced frame turns before that second and behind it. Where it
   *   falls freely, or is pushed straight down, it goes over to the next turn that is known.
   * - A tolerance of 0 becomes that of the engine. One that asks for too many pieces is
   *   kept as nearly as a share of them allows, and `error` tells what is met.
   *
   * The cost grows with the pieces.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/path-playing/playWay.ts` orchestrating `holdProgress`, `clearTurns`, `playFinest`, `composeWay`, `findFrameAxes`, `leanWay`, `balanceWay`, `turnWay`, and `easeLean`. General over any spatial curve, progress curve, heading, bank, and balance declaration without reading rigs or subject names, isolating missing attitude, clock overflow, or zero-quaternion passes into typed findings beside playable curves.
   *
   * Gap: HEAD has no full green Engine CI run (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red), and `playWay` has unresolved retry/copy overhead and lacks work-count guards. Owner: Kinematics (`path-playing`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `playWay.ts`:
   * - Demand and early exits | used | Exits early with stationary `stay()` curves on clock overflow/collapse (`!(finish > start && finish < Infinity)`), skips attitude/heading/bank/balance work when `props.attitude === null`, and suppresses redundant `bank` when `balance` already covers it.
   * - Staging, shared results and proofs | used | Composes spatial and timing curves once before playback so playback evaluates one cubic curve directly; memoizes bounding-box diagonal `extent()` lazily via `diameter` only when needed by `playFinest` or failure paths.
   * - Independent groups, cancellation and backpressure | inapplicable | Single-frame trajectory composition with bounded `MOST_PIECES` budget.
   * - Declared motion, closed forms, solving unknowns, simulation | used | Direct Hermite cubic composition of declared curves (`composeWay`, `turnWay`, `leanWay`, `balanceWay`) preserving exact knots and skipping unnecessary subdivision on straight or even-progress spans (`AutoMovieKinematicsPathPlaying.test.ts#a way with an even progress and a straight one are met by their own pieces`); runs no iterative pose solve or physics simulation.
   * - Adaptive subdivision and copy avoidance | unresolved | Counterexample: `playWay.ts` lines 88-93 call `unrollPieces()` unconditionally on `place`, `attitude`, and `progress`, and `playFinest` lines 118-122 re-runs `composeWay` from scratch at coarser allowances whenever `MOST_PIECES` is exceeded instead of retaining/pruning coarse pieces in one pass. Owner: Kinematics (`path-playing`).
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, stable order | used | Flat piecewise cubic output in chronological knot order; mesh/packing/symmetry/topology methods are inapplicable.
   * - Simplify inner calculations (algebra, recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, block solves, shared factors, stopping at tolerance) | used | Uses `AutoMovieGeometryCubicPieceOperations.cubicRange` for exact per-piece cubic extrema (`extent`), analytic curve derivatives for speed/acceleration/curvature, and stops subdivision once error meets `tolerance.distance` / `tolerance.angle`; linear programming and block solves are inapplicable.
   * - Bound approximation error (direct extrema, interpolation, polynomial/rational fits, least squares, minimax, fitted bounds, discontinuities, exact fallback) | used | Preserves knots and discontinuities across bends/creases (`AutoMovieKinematicsPathPlaying.test.ts#touching the crease of a way does not use its far slope`, `#a lean on a way that jumps in its bend is taken half before it and half behind, and one straight up is told`), allocates half the angular tolerance to lean/balance and half to attitude, and returns certified `error` bounds; rational/minimax fits are rejected in favor of `IAutoMovieStagedCurve` cubics.
   * - Final error check | used | Returns proven `error: { distance, angle }` verified in `AutoMovieKinematicsPathPlaying.test.ts#every second lies within the tolerance of the way`, `#no second is off by more than the told error, and that is within the tolerance`, and `#lengths a thousand times smaller or greater take the same pieces`.
   * - Reuse (shared primitives, no global caches) | used | Calls `AutoMovieGeometryCubicPieceOperations`, `AutoMovieGeometryMath`, `AutoMovieGeometryQuaternion`, and `AutoMovieGeometryVector3` directly; stateless with no global cache or `WeakMap`.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | `AutoMovieKinematicsPathPlaying.test.ts` checks equal piece counts across scales and even/straight ways, but lacks deterministic work-count guards bounding `composeWay` retries, N vs 2N piece scaling, allocations, and proving zero attitude/lean work when `attitude === null` vs a demanded control; instancing and GPU are inapplicable. Owner: Kinematics (`path-playing`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Pre-compiles composed place and attitude curves over seconds once before playback with zero global caches so playback readers only locate and evaluate one cubic per channel. Unsatisfied because `playFinest` re-composes from scratch on piece-budget backoff, work-count guards are missing, and HEAD has no full green Engine CI run. Owner: Kinematics (`path-playing`).
   *
   * - satisfied: false
   */
  export function play(
    props: IProps,
  ): IAutoMovieStagingResult<IPlayed, IPlayed> {
    return playWay(props);
  }
}
