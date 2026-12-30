import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
  IAutoMovieTolerance,
} from "@automovie/interface";

import { layApproach } from "../internal/approach-laying/layApproach";

/** Lay the way of each coordinate through solved poses. */
export namespace AutoMovieKinematicsApproachLaying {
  /** What is asked. */
  export interface IProps {
    /** The state that is there at the begin, with its rates. */
    readonly from: IAutoMovieResolvedPose;

    /**
     * Curves that still run below the new movement, or `null`. It is added to them, so
     * value, speed and acceleration go on without a jump where a target was shifted
     * while the body was on its way. `from` is then the state on them at `start`.
     */
    readonly over: readonly IAutoMovieResolvedPieces[] | null;

    /** The second of the begin. */
    readonly start: number;

    /**
     * What is met one after the other without a hold between, in rising order of the
     * seconds. Coordinates that a relation keeps begin a new list behind it.
     *
     * @minItems 1
     */
    readonly targets: readonly ITarget[];

    /** The roots and coordinates that move. All others keep their value. */
    readonly unknowns: readonly IUnknown[];

    /** By how much the place and the attitude of a root may pass a turning point without being named. */
    readonly tolerance: IAutoMovieTolerance;
  }

  /** What moves of one body. */
  export interface IUnknown extends IAutoMovieResolvedPart.IUnknown {
    /**
     * The root moves relative to its bearer when present, in the world otherwise.
     * A forward movement in the world can reverse in the moving frame.
     */
    readonly in?: "bearer";

    /**
     * By how much each of `coordinates` may pass a turning point without being named,
     * in their order and each in its own unit.
     */
    readonly tolerances: Float64Array;

    /**
     * How fast each of `coordinates` may go, in their order and each in its own unit in a second,
     * infinite where nothing bounds it. Absent, nothing bounds any of them.
     */
    readonly speeds?: Float64Array;

    /** The greatest rate of these speeds, in the same way. */
    readonly accelerations?: Float64Array;

    /** The least value of each of `coordinates`, in the same way. A way that would pass it brakes sooner. */
    readonly leasts?: Float64Array;

    /** The greatest values, in the same way. */
    readonly mosts?: Float64Array;
  }

  /** One pose that is met. */
  export interface ITarget {
    /** Its second. */
    readonly second: number;

    /**
     * The solved pose. Its rates are the speeds with which it is passed. A target
     * that has none leaves its speed to the movements that overlap there.
     */
    readonly pose: IAutoMovieResolvedPose;

    /**
     * Solved poses that are passed on the way to it, in rising order of their seconds,
     * which lie between the target before it and this one. Without any the way is straight
     * in the coordinates. The way is drawn to them by an addition that has neither value
     * nor rate nor acceleration at both targets, so these are met as they are without it.
     */
    readonly through: readonly IThrough[];

    /** The time of its movement. */
    readonly time: ITime;

    /** Coordinates that take a time of their own. */
    readonly own: readonly IOwn[];

    /** Movements of stated size that are added to the ones that are found. */
    readonly beside: readonly IBeside[];
  }

  /** A pose between two targets. Its rates count for nothing. */
  export interface IThrough {
    /** Its second. */
    readonly second: number;

    /** The solved pose. */
    readonly pose: IAutoMovieResolvedPose;
  }

  /** When a movement runs. */
  export interface ITime {
    /** The second at which it begins. It may lie before the earlier target. */
    readonly begin: number;

    /** Share of the whole movement at which it is fastest. */
    readonly peak: number;

    /**
     * Share of the whole movement at which the target is met, or `null` when it
     * follows from the speed.
     */
    readonly share: number | null;

    /**
     * The least share at which the target may be met where the speed decides it, for a
     * movement whose room behind the target is known. The whole speed up to that of this
     * share then comes from one step, and behind the target it runs out by itself. Absent, a target is
     * met with a third of the step behind it, and a second movement gives what is missing of the speed.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    readonly least?: number;

    /**
     * Seconds in which it comes to rest when it still moves at the target, or `null`
     * when it runs out by its own step. Only at the last target, such as a touch that
     * leaves a coordinate little room behind it. Its acceleration then jumps there. One
     * that has less room than others states its own, and the others go on as they were.
     *
     * @exclusiveMinimum 0
     */
    readonly stop: number | null;
  }

  /** The time of one coordinate. */
  export interface IOwn extends ITime {
    /** Number of the body. */
    readonly body: number;

    /** Number of the coordinate. */
    readonly coordinate: number;
  }

  /** A movement whose size is stated. */
  export interface IBeside {
    /** Number of the body. */
    readonly body: number;

    /** Number of the coordinate. */
    readonly coordinate: number;

    /** The second at which it begins. */
    readonly begin: number;

    /** The second at which it is over. */
    readonly end: number;

    /** Share of its time at which it is fastest. */
    readonly peak: number;

    /** Change of the coordinate, degrees or metres. */
    readonly change: number;
  }

  /** The ways. */
  export interface ILaid {
    /** The curves of the unknowns. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /**
     * Every root and coordinate that goes past a target or its begin, in rising order:
     * of each body the place, the attitude and then the coordinates.
     */
    readonly beyond: readonly IBeyond[];
  }

  /** A root or a coordinate that goes further than it was asked. */
  export interface IBeyond {
    /** Number of the body. */
    readonly body: number;

    /** Number of the coordinate, or which part of the root. */
    readonly coordinate: number | "place" | "attitude";

    /** Number of the target in `targets`, or -1 for the begin. */
    readonly target: number;

    /** The second at which it is furthest. */
    readonly second: number;

    /** How far past it, in the unit of the coordinate, metres for a place and degrees for an attitude. */
    readonly amount: number;
  }

  /**
   * Write one rise and one fall of the speed for each coordinate and target.
   *
   * Every coordinate has the value of each target at its second. The movements to
   * the targets are added, and their sizes are found together, because one that
   * begins early still acts on the target before it. For each coordinate that is a
   * small system with a narrow band. A movement of stated size is added first, and
   * the found ones make up for it, so each target is met with it. Between two targets
   * a coordinate without such a movement does not go back on its way. One that turns at
   * a target comes to rest there and does not pass it, although its next movement has
   * already begun. Where a stated speed or the state at the begin lead it further, the
   * answer says by how much. A movement that is not over at the last target goes on in
   * the curve, so a caller that lets it run out has it already. A root turns by the
   * shortest way, and evenly also where that is up to half a turn.
   *
   * The speed of a coordinate rises and falls without a jump of its acceleration. Where this
   * passes a limit that the way of the least acceleration keeps in the same time, it goes by
   * that one: the speed rises evenly, stays at its greatest where it has to, and falls evenly.
   *
   * It solves no pose and looks at no relation, so what the way passes through is for
   * others to find. Every speed at a target is met, also one against its way. A changed
   * target, second or share costs no pose.
   *
   * What cannot be laid as it is asked is laid as near to it as it can be, and a finding
   * names the difference. A speed along the way of three times the mean one and more is
   * lowered to just below that, with the longest time that would admit it. A coordinate whose
   * acceleration and range are known goes back for it as far as these allow. A target whose
   * second does not follow the one before is left out. A time is brought to the nearest one
   * that a movement can have. Movements that overlap too far to decide their sizes follow
   * one another. A body without any pose gets no pieces.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/approach-laying/layApproach.ts` calling `keepTargets`, `prepareUnitStep`, `listTracks`, `layTrack`, `findBeyond`, `countPassed`, and `levelTracks`. General across any rig's root and scalar coordinates without subject knowledge or pose solving, reporting missing bodies, conflicting targets, or over-speed adjustments as ordered findings.
   *
   * Gap: HEAD has no full green Engine CI run (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red), root attitude error test allows 1 deg (above the 0.5 deg spatial rotation limit), and `layApproach` has quadratic body lookups and unguarded retry loops. Owner: Kinematics (`approach-laying`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `layApproach.ts`:
   * - Demand and early exits | used | Skips bodies missing all poses, returns `under ?? standStill(...)` immediately when `targets.length === 0`, skips `levelTracks` when `passed === 0 && !isShort()`, and emits `null` curves for stationary coordinates (`AutoMovieKinematicsApproachLaying.test.ts#what never moves has a value and no curve`).
   * - Staging and independent groups | used | Solves each root and coordinate track independently via a narrow banded linear system (`buildStepSystem` / `layTrack`) instead of coupling coordinates.
   * - Shared results and proofs | unresolved | Memoizes `prepareUnitStep(peak)` in a per-call `steps` map, but `bodyOf(pose)` (`layApproach.ts` lines 44-56) performs an `O(B)` linear scan `pose.bodies.find(...)` per `(unknown, target)` pair (`O(U * T * B)` instead of indexing `pose.bodies` by body id once per target). Owner: Kinematics (`approach-laying`).
   * - Cancellation and backpressure | inapplicable | Synchronous compile-time curve laying pass.
   * - Declared motion, closed forms, solving unknowns, simulation | used | Uses closed-form eased-step basis (`prepareUnitStep`) and small banded linear solves for overlapping step amplitudes with zero pose solving or physics simulation.
   * - Adaptive retry and copy avoidance | unresolved | Counterexample: `layWhole()` (`layApproach.ts` lines 206-218) re-runs `layTrack` from scratch when any turn overshoots, and lines 113-135 re-run `layWhole(level)` across every candidate in `levelTracks(track, limits)` without sharing unchanged sub-spans; attitude overshoot copies `Float64Array` into JS arrays via `[...met]`, `[...values]`. Owner: Kinematics (`approach-laying`).
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, stable order | used | Flat piecewise cubic output and deterministically sorted `beyond` findings (`body`, `coordinate`, `target`); mesh/packing/symmetry/topology methods are inapplicable.
   * - Simplify inner calculations (algebra, recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, block solves, shared factors, stopping at tolerance) | used | Narrow-band block linear solve per track with analytic unit-step derivatives and exact overshoot extrema (`findBeyond`); linear programming is inapplicable.
   * - Bound approximation error (direct extrema, adaptive subdivision, interpolation, polynomial/rational fits, least squares, minimax, fitted bounds, discontinuities, exact fallback) | used | Computes exact overshoot extrema (`findBeyond`), handles held-root frame conflicts as explicit velocity-continuous starts (`settleUnder`), and scales identically across 5 mm to 500 m (`AutoMovieKinematicsApproachLaying.test.ts#a way of 5 millimetres and one of 500 metres are the same curve`).
   * - Final error check | unresolved | Counterexample: `AutoMovieKinematicsApproachLaying.test.ts` line 605 asserts `"a root turns the shorter way and by at most one degree off the even turn"` (1 deg tolerance), which exceeds the 0.5 deg rotation approximation limit in `.agents/skills/optimization/spatial-error.md` without justification. Owner: Kinematics (`approach-laying`).
   * - Reuse (no global caches) | used | Per-call `steps` map only; zero module-level cache or `WeakMap`.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, distinct inputs, iterations, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | No work-count guard in `AutoMovieKinematicsApproachLaying.test.ts` verifies `O(T)` banded solve scaling (N vs 2N targets), bounds `layTrack` retries, or proves zero `levelTracks` work when within limits vs an exceeding control; instancing and GPU are inapplicable. Owner: Kinematics (`approach-laying`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Compiles approach curves once before playback with zero global caches so playback reads only evaluate cubics. Unsatisfied because `bodyOf` scans `O(U * T * B)`, `layWhole`/`levelTracks` re-run full track solves without work-count guards, root attitude test checks a 1 deg bound above the 0.5 deg limit, and HEAD has no full green Engine CI run. Owner: Kinematics (`approach-laying`).
   *
   * - satisfied: false
   */
  export function lay(props: IProps): IAutoMovieStagingResult<ILaid, ILaid> {
    return layApproach(props);
  }
}
