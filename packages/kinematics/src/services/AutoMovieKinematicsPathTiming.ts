import type {
  AutoMovieResolvedNumbers,
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
  IAutoMovieStagingOpponentLimit,
  IAutoMovieStagingPace,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { integrateRate } from "../internal/path-timing/integrateRate";
import { timePath } from "../internal/path-timing/timePath";
import type { StagedFinding } from "../internal/staged-answers/StagedFinding";

/** Let time run along a way that is known in space. */
export namespace AutoMovieKinematicsPathTiming {
  /** What is asked. */
  export interface IProps {
    /**
     * Everything that moves along the way, as curves over the way's own
     * parameter from 0 to 1 in place of seconds, with what each of them bears.
     */
    readonly along: readonly ITrack[];

    /** How time runs, with its numbers read. */
    readonly pace: AutoMovieResolvedNumbers<IAutoMovieStagingPace>;

    /** Change of the parameter per second at the begin, from the state there. */
    readonly start: number;

    /** Change of the parameter per second at the end. */
    readonly end: number;

    /** Seconds it shall take, or `null` for the least that is possible. */
    readonly duration: number | null;

    /**
     * Parameters that have to be passed at stated seconds after the begin, in
     * rising order. Only a keyed pace has any.
     */
    readonly marks: readonly IMark[];

    /** Places that are passed at rest, in rising order: corners and pauses. */
    readonly rests: readonly IRest[];

    /** Greatest error of a second. */
    readonly tolerance: number;

    /**
     * Greatest error of a direction, degrees. The way has no corner where it turns by less
     * at one place. Absent, that is 0.001 radians.
     *
     * @exclusiveMinimum 0
     */
    readonly angle?: number;
  }

  /** One curve and its limits. Absent limits do not bound. */
  export interface ITrack {
    /**
     * Values over the parameter. The limits of a place count along its length and
     * those of an attitude along its angle.
     */
    readonly curve: IAutoMovieStagedCurve;

    /** Greatest speed, metres or degrees or units of a channel per second. */
    readonly speed: number | null;

    /** Greatest gain of speed, per second squared. */
    readonly acceleration: number | null;

    /** Greatest loss of speed, per second squared. */
    readonly braking: number | null;

    /** Greatest change of acceleration, per second cubed. */
    readonly jerk: number | null;

    /** The limit of a rig that a number above comes from, for the answer. */
    readonly limit: IAutoMovieStagingOpponentLimit | null;
  }

  /** A parameter with its time. */
  export interface IMark {
    /** Parameter, 0 to 1. */
    readonly at: number;

    /** Seconds after the begin. */
    readonly second: number;

    /** Change of the parameter per second there, or `null` when it is free. */
    readonly rate: number | null;
  }

  /** A place at which the way stands still. */
  export interface IRest {
    /** Parameter, 0 to 1. */
    readonly at: number;

    /**
     * Seconds that it stands there.
     *
     * @minimum 0
     */
    readonly seconds: number;
  }

  /** The timing that was found. */
  export interface ITiming {
    /** Seconds from begin to end. */
    readonly duration: number;

    /**
     * The least seconds that the limits allow, which the solve of the moments
     * takes as a bound. Beside an error that says that no time keeps the limits they
     * are those of the pace alone, 0 where it can have any.
     */
    readonly least: number;

    /**
     * The greatest seconds that the stated speeds at both ends allow without a stop
     * or a way back, or `null` when nothing bounds them. The solve of the moments
     * takes them as a bound too.
     */
    readonly most: number | null;

    /**
     * Whether this is the least timing and every longer one is the same course played slower, so
     * that none of them has to be asked for. Absent, that is not known.
     */
    readonly scales?: boolean;

    /** The parameter over the seconds since the begin. It never falls. */
    readonly progress: IAutoMovieStagedCurve;

    /** The original coordinate law when one scalar length sets a rest-to-rest pace. */
    readonly scalar?: IScalar;

    /** The limit that forbids less time than `least`, or `null` when none does. */
    readonly tight: ITight | null;
  }

  /** A timed coordinate before fitting the inverse from its length to the path parameter. */
  export interface IScalar {
    /** Index of the coordinate's first limited track in `along`. */
    readonly track: number;

    /** Signed values in the track's own units over seconds since the begin. */
    readonly curve: IAutoMovieStagedCurve;
  }

  /** The limit that makes a way slow. */
  export interface ITight {
    /** Number of the curve in `along`. */
    readonly track: number;

    /** Which limit. */
    readonly by: "speed" | "acceleration" | "braking" | "jerk";
  }

  /**
   * Find how the parameter runs over time.
   *
   * The way itself is never changed. An answer without an error keeps every limit. The limits
   * of a stated pace, and those of the change of acceleration on a way that bends, are
   * sampled: read at even steps of each piece and at the top between them. A limit counts as
   * kept while one part in ten thousand more time would keep it, which is 1 ms in 10 s. The speed at the begin is the one that
   * is there, so a way that starts out of a motion does not jump. At every place
   * in `rests` the speed is 0. Marks are passed with the least squared acceleration,
   * as long as the parameter does not run back. Where it would, its rate is bounded
   * so that it does not. So between two marks at one place the way stands.
   *
   * The fastest pace has the least duration that was found under all limits. It is
   * exact on a straight way and where a place alone has limits, with a limit of jerk
   * within 1 hundredth there. Elsewhere it may be a little longer than the best, and
   * with a limit of jerk it is not known by how much. The others have the stated
   * duration or, without one, the least at which they keep the limits. A keyed pace
   * holds its marks, so only the time behind the last one is found, and a mark at the
   * end is the duration. A damped pace comes to rest at the end and waits there when
   * it is given more time.
   *
   * What cannot be had is told by an error, and the timing stands beside it. The stated
   * duration stays, and so do the seconds of the marks that lie in it, in their order. The
   * limit gives way, and where that does not help the pace: the way then goes forward at one
   * even speed between those at its ends. An eased way that has too much time for its speed at
   * the end gets the greatest one that this time allows. The course never runs back.
   *
   * `missed` tells of a duration, a mark or a speed that the limits forbid, with the least
   * duration and the limit. `undecided` tells of a duration below that of the shortest course
   * that was found, where no proof forbids a shorter one. With a limit of
   * jerk and a speed at an end, a way with more time than the least takes one ramp to a speed
   * between both and one from it, and an error names the limit that they exceed.
   *
   * A limit of jerk holds between begin and end. Where the bend of a curve jumps, and beside
   * marks at which the acceleration has to step, it bounds nothing, which is told as
   * `conflict`.
   *
   * There is no timing, and `value` is `null`, only without any time: when 0 seconds are
   * stated, or none, and neither a limit nor a speed at an end gives them.
   *
   * `least` is known without a second of any moment. So a path is timed once,
   * before the moments are solved, and is timed again for the duration that it
   * was given. The cost grows with the pieces of the curves.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/path-timing/timePath.ts` orchestrating `checkPace`, `findCorners`, `boundTracks`, `timeStretch`, `shareDuration`, `shortenRuns`, and `joinTiming`. General over any track curve (place, attitude, scalar) and rig limits without subject knowledge, returning ordered typed findings (`missing`, `missed`, `undecided`, `conflict`) beside a usable fallback timing whenever `asked > 0`.
   *
   * Gap: HEAD has no full green Engine CI run (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red), and `timePath` lacks certified outward-rounded bounds on curved jerk/pace checks and work-count guards. Owner: Kinematics (`path-timing`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `timePath.ts`:
   * - Demand and early exits | used | Exits early with `value: null` when `duration === null && loose` or `asked <= 0`; emits `scales: true` so callers can rescale longer rest-to-rest timings without re-solving (`AutoMovieKinematicsPathTiming.test.ts#a longer time from rest to rest is the same course at a slower pace`).
   * - Staging and independent groups | used | Splits the path at interior rests/corners into independent stretches (`stretches.map(timeStretch)`) solved separately and recombined via `shareDuration`/`joinTiming`.
   * - Shared results and proofs, copy avoidance | unresolved | Counterexample: `timePath.ts` lines 48-55 map every track through `unrollPieces(track.curve)` and allocate wrapper track objects even for non-periodic curves, and `tell()` lines 38-44 deduplicate findings via `O(E^2)` linear scan over `reason` strings. Owner: Kinematics (`path-timing`).
   * - Cancellation and backpressure | inapplicable | Synchronous compile-time path timing pass.
   * - Declared motion, closed forms, solving unknowns, simulation | used | Uses closed-form S-curve/trapezoidal/eased profiles on straight and single-limit tracks (`AutoMovieKinematicsPathTiming.test.ts#a change of acceleration on a straight way follows its closed form`, `#a place that alone has limits takes the time of its length`) and falls back to stretch search only under coupled curved/multi-track limits; runs no physics simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, stable order | used | Flat piecewise cubic `progress` output preserving stretch and mark order; mesh/packing/symmetry/topology methods are inapplicable.
   * - Simplify inner calculations (algebra, recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, block solves, shared factors, stopping at tolerance) | used | Computes stretch `[least, most]` feasible bounds before duration allocation (`shareDuration`), uses analytic derivatives on cubic tracks, and stops within `tolerance`; linear programming and root isolation are inapplicable at top level.
   * - Bound approximation error (direct extrema, adaptive subdivision, interpolation, polynomial/rational fits, least squares, minimax, fitted bounds, discontinuities, exact fallback) | unresolved | Counterexample: as documented in `AutoMovieKinematicsPathTiming.ts`, stated-pace and curved-path jerk limit verification samples even steps and midpoints rather than certifying intervals with outward-rounded bounds, and uses a hardcoded `1e-4` relative time slack ("one part in ten thousand") rather than deriving solely from caller `tolerance`. Owner: Kinematics (`path-timing`).
   * - Final error check | used | Distinguishes `missed` (proven `asked < proven`) from `undecided` (unproven shorter duration) and checks scale invariance and limit obedience across `AutoMovieKinematicsPathTiming.test.ts`.
   * - Reuse (primitives, indexes, tables, prepared readers, no global caches) | used | Stateless per call with zero global cache or `WeakMap`; provides `scales` witness to skip re-timing for longer rest-to-rest durations.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | No work-count guard in `AutoMovieKinematicsPathTiming.test.ts` bounds stretch evaluations, `N` vs `2N` curve-piece scaling, allocations, or proves `scales` skips re-timing vs an unoptimized control; instancing and GPU are inapplicable. Owner: Kinematics (`path-timing`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Pre-compiles `progress` cubic curve and `least`/`most`/`scales` bounds once before playback without global caches so playback reads never re-time paths. Unsatisfied because `unrollPieces` runs unconditionally, curved jerk checking relies on sampling with hardcoded `1e-4` slack rather than certified bounds, work-count guards are missing, and HEAD has no full green Engine CI run. Owner: Kinematics (`path-timing`).
   *
   * - satisfied: false
   */
  export function time(
    props: IProps,
  ): IAutoMovieStagingResult<ITiming, ITiming | null> {
    return timePath(props);
  }

  /** A number that changes at a stated speed, without a value at the end. */
  export interface IRated {
    /** Its speed over the seconds, in its own unit per second. */
    readonly rate: IAutoMovieStagedCurve;

    /** When it changes. The end is later than the begin. */
    readonly interval: IAutoMovieMotionInterval;

    /**
     * Seconds in which it goes over from the speed that is there to the stated one, and
     * from that to rest before the end. More than half of the interval counts as half. With 0
     * it has the stated speed from the begin to the end.
     *
     * @minimum 0
     */
    readonly ramp: number;

    /** The number at the begin. */
    readonly value: number;

    /** The speed that is there at the begin. */
    readonly speed: number;

    /**
     * Greatest error of the number. Zero means that no approximation is allowed.
     *
     * @minimum 0
     */
    readonly tolerance: number;
  }

  /** A directly playable scalar curve with the decisions that affected it. */
  export interface IIntegrated extends IAutoMovieStagedCurve {
    /** A shortened ramp first, then the largest unmet interpolation error, if any. */
    readonly findings: readonly StagedFinding[];
  }

  /**
   * Write a number that changes at a stated speed over the seconds.
   *
   * It has no place to arrive at, so the time is the stated one and nothing is searched.
   * At every knot the value and the speed are exact, and between two knots the value is
   * within the tolerance where the curve can represent it. A quartic without a positive
   * allowance or enough precision keeps both ends and reports the remaining error.
   *
   * No limit is read here. How fast the stated speed itself changes between two of its keys
   * follows from its curve before any number does. The cost grows with the pieces.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/path-timing/integrateRate.ts`. General closed-form scalar integration of any piecewise cubic rate curve over `[start, end]` with optional start/end ramps, delegating cubic piece reads/writes to `AutoMovieGeometryCubicPieceOperations` and reporting clipped ramps or unrepresentable quartic remainders as ordered warnings.
   *
   * Gap: HEAD has no full green Engine CI run (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red), and `integrateRate` performs avoidable per-knot scratch allocations and lacks work-count guard tests. Owner: Kinematics (`path-timing`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `integrateRate.ts`:
   * - Demand, early exits and staging | used | Pre-computes exact subdivision count `parts = ceil((missed / tolerance)^(1/4))` directly from quartic remainder `|c3| h^4 / 64` without iterative search; keeps `parts = 1` whenever degree `<= 3` (`missed <= tolerance`).
   * - Independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Single-channel sequential integral over ordered knots with no coupling or async stream.
   * - Declared motion, closed forms, solving unknowns, simulation | used | Closed-form quartic antiderivative `gone(u)` and exact Hermite cubic remainder bound (Burden & Faires Theorem 3.9); zero solving or simulation.
   * - Copy avoidance and memory layout | unresolved | Counterexample: `integrateRate.ts` lines 106, 148-151 allocate a fresh `Float64Array(4)` per knot (`piece`), two `Float64Array(1)` per `speedAt()` call (up to 4 typed arrays per knot), and spread into dynamic JS arrays `times: number[]` / `coefficients: number[]` before copying via `Float64Array.from(...)` instead of reusing one scratch `piece` and `values`/`changes` pair. Owner: Kinematics (`path-timing`).
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, stable order | used | Flat piecewise cubic output in chronological knot order; geometry representation methods are inapplicable.
   * - Simplify inner calculations (algebra, recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, block solves, shared factors, stopping at tolerance) | used | Horner evaluation of `gone(u)` and `speedIn(u)`, exact fourth-root piece count from `|c3| h^4 / 64`, and clock-resolution guard `Math.max(|from|, |to|) * EPSILON`; iterative solvers are inapplicable.
   * - Bound approximation error (direct extrema, adaptive subdivision, interpolation, polynomial/rational fits, least squares, minimax, fitted bounds, discontinuities, exact fallback) | used | Exact cubic Hermite remainder `|c3| h^4 / 64` bounds max error globally without sampling; splits at ramp boundaries and all interior rate knots; reports `worst` warning when `tolerance === 0` or sub-ULP clock spacing prevents subdivision (`AutoMovieKinematicsPathTiming.test.ts#zero allowance keeps exact integrals and reports only quartic errors`, `#unrepresentable subdivisions keep the interval and name the requested error`, `#a coarse clock keeps its one representable interior knot`).
   * - Final error check | used | Exact knot values and speeds plus certified `|c3| h^4 / 64 <= tolerance` verified across magnitudes in `AutoMovieKinematicsPathTiming.test.ts#integration preserves exact values and error bounds across speed, value, and time magnitudes`.
   * - Reuse (shared primitives, no global caches) | used | Calls `AutoMovieGeometryCubicPieceOperations.writeCubicPiece` and `readStagedCurve` directly with zero global caches.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | No work-count guard in `AutoMovieKinematicsPathTiming.test.ts` bounds output piece count against the closed-form fourth-root formula, checks N vs 2N knot scaling, or bounds scratch allocations vs an unoptimized adaptive-bisection control; instancing and GPU are inapplicable. Owner: Kinematics (`path-timing`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Compiles a directly playable scalar cubic curve once before playback with no global caches so playback reads only locate and evaluate cubic segments. Unsatisfied because `integrateRate` allocates per-knot scratch typed arrays, lacks work-count guards, and HEAD has no full green Engine CI run. Owner: Kinematics (`path-timing`).
   *
   * - satisfied: false
   */
  export function integrate(props: IRated): IIntegrated {
    return integrateRate(props);
  }
}
