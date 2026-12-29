import type {
  AutoMovieCompilerSide,
  AutoMovieStagingRank,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingOpponentLimit,
  IAutoMovieStagingOutcome,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { solvePose } from "../internal/pose-solve/solvePose";
import type { AutoMovieKinematicsFrameReading } from "./AutoMovieKinematicsFrameReading";
import type { AutoMovieKinematicsReach } from "./AutoMovieKinematicsReach";
import type { AutoMovieKinematicsStatementMeasuring } from "./AutoMovieKinematicsStatementMeasuring";

/** Solve the poses of one part at one moment. */
export namespace AutoMovieKinematicsPoseSolve {
  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The statements that have to hold and the roots and coordinates that may move. */
    readonly part: IAutoMovieResolvedPart;

    /** The second on the staging's clock. */
    readonly second: number;

    /** From which side a change at this second is read. */
    readonly side: AutoMovieCompilerSide;

    /** The second of each moment, for values that change over time. */
    readonly seconds: Float64Array;

    /**
     * Every body that the part reads, as it is before this part is solved: a
     * base with its additions, results of earlier parts, or rest values. The
     * answer departs from it as little as the wishes allow.
     */
    readonly near: IAutoMovieResolvedPose;

    /**
     * Weight of each freedom's departure from `near`, in the order of the
     * unknowns of the part: a root as three shifts and three turns, then its
     * coordinates. They multiply the squares of radians and metres, and only their
     * ratios count.
     */
    readonly costs: Float64Array;

    /**
     * A guess to begin from, such as the answer at a neighbouring moment, or
     * `null` to begin at `near`. It saves rounds. It is read only for the freedoms in
     * `habits`. Any other one always begins at `near`, so that a small change of what is
     * stated keeps the pose near the stated one.
     */
    readonly guess: IAutoMovieResolvedPose | null;

    /**
     * The answer that the same statements had here from another `near` or under another mass. Every freedom
     * begins there instead of at `near` or the guess, which saves rounds. The answer still departs from `near`
     * as little as it can. Absent, the question was not asked before.
     */
    readonly former?: IAutoMovieResolvedPose;

    /** Poses at other moments that the statements read, by number of moment. */
    readonly kept: readonly IKept[];

    /** Places of the ways that the statements follow, at this second. */
    readonly ways: readonly AutoMovieKinematicsStatementMeasuring.IWay[];

    /**
     * Where the round surfaces of the statements are at a known slip, at this second. The slip
     * of one that has none is not held, and that is told as missing. Absent, nobody gives one.
     */
    readonly rolled?: readonly AutoMovieKinematicsStatementMeasuring.IRolled[];

    /**
     * What the stated ties of the part remember at this second. One that remembers something
     * and has no entry is not kept, and that is told as missing. Absent, nobody gives one.
     */
    readonly tied?: readonly AutoMovieKinematicsStatementMeasuring.ITied[];

    /**
     * Places at which additions want frames, at this second. They count after every wish
     * and before the smallness of the departure.
     */
    readonly moved: readonly AutoMovieKinematicsStatementMeasuring.IMoved[];

    /**
     * Links that keep the place, the attitude and the velocity that they have in `near`. They
     * count before every wish, like what a rig keeps. Absent, none does.
     */
    readonly stays?: readonly IStay[];

    /**
     * The solids that keep a distance, or `null` when none does. Their distances are
     * read again in every round. A pair counts by its own rank.
     */
    readonly solids: AutoMovieKinematicsStatementMeasuring.ISolids | null;

    /**
     * Frames that belong to another movement than this one, read at this second with their
     * value and rate. A frame with the rule `base` is found here by what it says. One that is
     * missing leaves what reads it untested. Absent, no such frame is known.
     */
    readonly tracks?: readonly AutoMovieKinematicsFrameReading.ITrack[];

    /**
     * The bodies where only their bases place them, or `null` when no frame asks for
     * it.
     */
    readonly bases: IAutoMovieResolvedPose | null;

    /**
     * Numbers of the freedoms of the part, in the order of `costs`, whose value in
     * `near` nobody has stated. For these the comfort of the rig decides what the
     * statements leave open, and for any other one `near` does. The rule of a chain for
     * its free turn counts only when every freedom that moves the joint it names is
     * listed. A second begin is tried only when all freedoms of the part are listed.
     */
    readonly habits: Int32Array;

    /** Where the common mass of some bodies has to be, from its own movement. */
    readonly masses: readonly IMassPlace[];

    /**
     * Speeds that coordinates and roots may have at this moment and the seconds
     * to the neighbours, or `null` when the limits of speed are met elsewhere.
     */
    readonly reach: IReach | null;

    /**
     * Rates between which each freedom shall lie when `near` has rates, or `null`. They
     * count after all statements and before the smallness of the departure, so no speed
     * of a statement is given up for them.
     */
    readonly rates: IRates | null;

    /**
     * Numbers of the bodies that pass this second with one rate for both of its sides. A
     * coordinate of theirs that stands at an end of its range has the rate 0 there, since any
     * other one would lead beyond the end on one side. A body that is absent may leave the end
     * with a speed, as one that begins or ends here or has another rate on each side. Absent,
     * no body passes.
     */
    readonly passing?: Int32Array;

    /** Greatest number of rounds. */
    readonly rounds: number;

    /**
     * Optional reach-bound helper (e.g., session-cached reach from the caller). Omitted,
     * `AutoMovieKinematicsReach.bound` is called directly.
     */
    readonly boundReach?: typeof AutoMovieKinematicsReach.bound;
  }

  /** A link that stays as it is. */
  export interface IStay {
    /** Number of the body. */
    readonly body: number;

    /** Number of the link. */
    readonly link: number;
  }

  /** The pose at another moment. */
  export interface IKept {
    /** Number of the moment. */
    readonly moment: number;

    /** The bodies there. */
    readonly pose: IAutoMovieResolvedPose;
  }

  /** The place of a common mass at this second. */
  export interface IMassPlace {
    /** Numbers of the bodies. */
    readonly bodies: Int32Array;

    /** Centre of mass, metres. A direction with `null` is free. */
    readonly centre: readonly [x: number | null, y: number | null, z: number | null];

    /** Its velocity, metres per second, or `null` when no rates are asked. */
    readonly velocity: IAutoMovieVector3 | null;

    /**
     * Borders that the centre of mass may not cross, as its contacts bear it.
     * Empty when only the place counts.
     */
    readonly edges: readonly IEdge[];

    /** Its rank. */
    readonly rank: AutoMovieStagingRank;
  }

  /** A plane that keeps the centre of mass on one side. */
  export interface IEdge {
    /** Unit direction in the world. */
    readonly normal: IAutoMovieVector3;

    /** Greatest product of the centre with `normal`, metres. */
    readonly most: number;
  }

  /** A pose nearby in time that limits what can be reached. */
  export interface IReach {
    /** The pose at a moment that is already solved. */
    readonly from: IAutoMovieResolvedPose;

    /** Seconds between it and this moment. */
    readonly over: number;

    /** Direction from this neighbour to the new knot, when its joint rates are kept for this solve. */
    readonly direction?: 1 | -1;

    /** The solved pose on the opposite side and the seconds to it, when both bound the joints. */
    readonly other?: Pick<IReach, "from" | "over" | "direction">;

    /** Limit joint travel alone when the root follows a separate movement. */
    readonly jointsOnly?: boolean;
  }

  /** Bounds of rates, in the order of the unknowns of the part. */
  export interface IRates {
    /** Least rates, metres or degrees per second. */
    readonly least: Float64Array;

    /** Greatest rates, in the same units. */
    readonly most: Float64Array;
  }

  /** The solved pose. */
  export interface ISolved {
    /**
     * The bodies whose unknowns belong to the part. This is the pose that was
     * tested, to the last bit. When `near` has rates, so has this: those that keep
     * the statements true while everything outside the part moves on, on the asked
     * side of the moment, and are the nearest to those of `near` that do. Two solved
     * moments can then be joined over a longer time without a further solve between them.
     */
    readonly pose: IAutoMovieResolvedPose;

    /** One answer for each direction that each statement of the part asks for. */
    readonly answers: readonly IAnswer[];

    /** Limits of the rigs that hold the pose back. */
    readonly limits: readonly IAutoMovieStagingOpponentLimit[];

    /** Rounds that were done. */
    readonly rounds: number;

    /**
     * Why it stopped. `settled`: no further step improves any wish. `stalled`: the slopes
     * still promise to improve a wish, but no step did it. `rounds`: the rounds were used
     * up. After the last two no miss in it is proven and none is a success.
     */
    readonly stopped: "settled" | "stalled" | "rounds";

    /**
     * Whether it is also the easiest near where the solve started, among those that serve
     * the wishes equally. A separate pose may be easier. A pose can meet every wish and
     * still not have come to rest in this. It is false too when no rates were found that keep
     * the statements true.
     */
    readonly eased: boolean;

    /**
     * Statements whose place the rates let go, because a stretched chain has no slope towards it.
     * How fast such a chain bends is seen only at another moment. Absent for none.
     */
    readonly yields?: Int32Array;

    /** Joint rates that may change independently without disturbing a rate row, in cost order. Absent for none. */
    readonly freeRates?: Int32Array;

    /**
     * Simultaneous changes of joint rates must leave each of these sums unchanged.
     * Terms give the unknown and its coefficient per degree or metre per second.
     * Only listed columns can move together. Absent where no joint pair can move.
     */
    readonly rateTies?: readonly (readonly (readonly [number, number])[])[];
  }

  /** What one statement got. */
  export interface IAnswer {
    /**
     * Number of the statement, or -1 for the place of a common mass and for a distance
     * that only the shared margin asks for.
     */
    readonly statement: number;

    /** Number of the pair in `solids` whose distance it is, or -1. */
    readonly pair: number;

    /** The direction or value, as the report names it, or `null` for the whole. */
    readonly part: string | null;

    /** True when the lower bound applies to several directions together, never to this one alone. */
    readonly together?: true;

    /** The outcome, measured again on the returned pose. */
    readonly outcome: IAutoMovieStagingOutcome;
  }

  /**
   * Find the pose nearest to `near` that serves the statements by their ranks.
   *
   * Ranges, couplings and closed loops of the rigs hold in every answer. A stated coupling
   * counts right behind them and before every wish. It has no answer of its own, and a wish
   * that it holds back names it. A
   * relation counts at both of its ends: when two bodies of the part hold each
   * other, both give way by their costs, unless the statement says who leads.
   * What a relation leaves open stays where it costs least, and a chain with a
   * rule for its free turn follows that rule before the costs count.
   *
   * Every statement is measured again on the finished pose, so an answer speaks
   * of what is returned. A wish that is missed is no refusal. It is `impossible`
   * only with a proof, such as a distance longer than the chain, and otherwise
   * `nearest` with the wishes and limits that stand against it.
   *
   * A stated speed asks for rates and never for another pose. When `near` has rates, those
   * of the answer serve it as far as the pose allows, after its place, and what it still
   * lacks is told as the miss of its statement.
   *
   * The answer depends on this moment, on `near` and on what is stated, and not
   * on the order of the statements. A `guess` can lead to another one of several
   * equal answers, so a caller that needs independence of its own order gives
   * none.
   *
   * There is always a pose. What cannot be read or measured on a pose asks nothing of it,
   * and an error names each such piece. A pose with errors is to be shown like any other.
   * A body that `near` leaves out begins at its rest values, and a freedom without a cost
   * above 0 costs 1. Both are told.
   *
   * It is called at the moments that need a solve and for the freedoms that may
   * move, never for all time and never for a body that no statement of the part
   * reads. The cost of a round grows with the cube of the unknowns of the part,
   * and with the links above the frames that are read.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/pose-solve/solvePose.ts` calling `stateProblem`, `searchPose`, `turnNearer`, `holdPose`, `answerPose`, and `rateOfPose`. Solves only the requested part unknowns at one instant from rig limits, couplings, loops, priorities, masses and contacts with no subject-specific branches or `@automovie/human` imports, isolating unreadable pieces into typed findings.
   *
   * Gap: latest full Engine CI run `52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` fails on two pose-solve related Kinematics tests (`#8851 loopedRig closeTip residual -0.12596013253722366 m` and `#8362 prepareSolvePlan coupled arm-1 turn share unchanged on comfort edit`), and HEAD has no full green run. Owner: Kinematics (`pose-solve`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `solvePose.ts`, `searchPose.ts`, and `tryDirect.ts`:
   * - Demand and early exits | used | Exits in 0 rounds when `freedoms.length === 0`, `rounds <= 0`, `fixedMassMiss` proves immovable center of mass, or `stands && worstMiss(start) <= SETTLED`; computes `holdPose` only when `rests` holds.
   * - Staging and shared results/proofs | unresolved | Direct `solve()` rebuilds `preparePoseRig(rig)` on every call (`stateProblem`), and even `bind({ kept: true })` passes `undefined` for `layout` when `props.rounds === 0` (`solvePose.ts` line 101), discarding cached rig layout on uncached rate queries. Owner: Kinematics (`pose-solve`).
   * - Independent groups and block solves | unresolved | Counterexample: `tryDirect.ts` and `solveSteps.ts` assemble one coupled `O(n^3)` system over all unknowns in `part` per round even when active rows decompose into disconnected freedom blocks (e.g., independent limbs or non-interacting bodies within one part). Owner: Kinematics (`pose-solve`). Repair: partition active constraint rows by connected freedom components and solve block-diagonally.
   * - Cancellation and backpressure | inapplicable | Single-instant synchronous pose solve with explicit `rounds` cap.
   * - Declared motion, closed forms, solving unknowns, simulation | unresolved | Uses `keyedDrive` and 2-DOF `foldPins` fast paths (`tryDirect.ts` lines 60-80, 102-105) and avoids physics simulation, but lacks general analytic 2-link/3-link chain closed-form warm starts and closed-loop `#8851` folding currently fails with `-0.126 m` residual in CI `52459461403`. Owner: Kinematics (`pose-solve`).
   * - Pruning, active traversal, stable order | used | `findBeyond` prunes unreachable targets before iterative search; statement order independence is enforced and tested in `AutoMovieKinematicsPoseSolve.test.ts#the order of the statements changes nothing`.
   * - Copy avoidance, packing, symmetry, repetition, shared topology, selective detail, flat expressions | unresolved | `readState`, `movePose`, and `answerPose` allocate new pose/row objects per round and `tryDirect` uses string-keyed `joined: Map<string, 1 | -1>` via `keyRows()` on every step; mesh/packing/symmetry/topology methods are inapplicable. Owner: Kinematics (`pose-solve`).
   * - Simplify inner calculations (algebra, recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, shared factors, stopping at tolerance) | used | Uses analytic joint Jacobians (`readState`), second-derivative curvature correction (`curveRows`), active-set linear/QP steps (`stepRanks`), reach-bound pruning (`boundReach`), and stops at `MET`/`SETTLED` tolerances within `rounds`; root isolation is inapplicable to static single-instant solve.
   * - Bound approximation error (direct extrema, adaptive subdivision, interpolation, polynomial/rational fits, least squares, minimax, fitted bounds, discontinuities, exact fallback) | inapplicable | Single-instant nonlinear constrained optimization re-measuring all original statements on the returned pose (`answerPose`); no time-curve approximation.
   * - Final error check | unresolved | Re-measures every statement on the returned pose to distinguish `settled`, `stalled`, `rounds`, `impossible`, and `nearest`, but `#8851` closed-loop residual (`-0.12596 m`) and `#8362` coupled comfort-edit turn share fail in Engine CI `52459461403`. Owner: Kinematics (`pose-solve`).
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, no global caches) | used | Stateless per call with no module-level cache or `WeakMap`; delegates solid clearance queries to `@automovie/physics` and math to `@automovie/geometry`; accepts caller-owned `boundReach` and `former`/`guess` warm starts.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, distinct inputs, iterations, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | `AutoMovieKinematicsPoseSolve.test.ts` and `.limb.test.ts` verify accuracy and rank ordering (including a 200-hinge chain), but lack explicit work-count guards bounding rounds, `readState` evaluations, allocations, or N vs 2N DOF scaling against an unoptimized control; instancing and GPU are inapplicable. Owner: Kinematics (`pose-solve`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Single-instant compile-time pose solver; playback reads never call `solve`. Unsatisfied because direct `solve` rebuilds rig layouts per call, `bind({ kept: true })` skips cached `layout` on `rounds === 0` queries and relies on deep structural `sameValue` comparison for single-entry reuse, work-count guards are missing, and Engine CI `52459461403` fails on `#8851` and `#8362`. Owner: Kinematics (`pose-solve`).
   *
   * - satisfied: false
   */
  export function solve(
    props: IProps,
  ): IAutoMovieStagingResult<ISolved, ISolved> {
    return solvePose(props);
  }

  /**
   * Serve one play. Only a caller that keeps both questions and answers immutable
   * for the play can share the last pose with a rate question at the same scene.
   * A direct caller may change even a typed array in place between questions.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/pose-solve/solvePose.ts` (`solvePose.prepare`). Returns either stateless `solve` or a play-scoped closure holding a `layouts` map (`preparePoseRig`) and one `last` reading guarded by a `busy` reentrancy flag. Keeps no module-level cache or subject knowledge.
   *
   * Gap: depends on `solvePose` which has active Engine CI `52459461403` failures (`#8851`, `#8362`) and no full green run on HEAD. Owner: Kinematics (`pose-solve`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `solvePose.prepare` and `reuse()` in `solvePose.ts`:
   * - Demand, early exits and staging | unresolved | Counterexample: `solvePose.ts` line 101 passes `props.rounds === 0 ? undefined : layout` to `stateProblem`, so an uncached `rounds === 0` rate query misses the `layouts` map and re-runs `preparePoseRig` from scratch. Owner: Kinematics (`pose-solve`).
   * - Shared results and proofs, copy avoidance | unresolved | Counterexample: `reuse()` (`solvePose.ts` lines 77-90) clones `rest` objects and runs deep structural `sameValue(inputs(props), inputs(before))` plus `beginPose(next)` comparison on every `rounds === 0` query instead of cheap reference/version checks, and retains only one `last` entry (alternating queries miss every time). Owner: Kinematics (`pose-solve`).
   * - Independent groups, cancellation and backpressure | used | Reentrant call while `busy` falls back to stateless `solvePose(props)` without corrupting `last`; async cancellation/backpressure are inapplicable.
   * - Declared motion, closed forms, solving unknowns, simulation | inapplicable | Wrapper/factory delegating all solving to `solvePose`.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, stable order | inapplicable | Closure factory owning only `Map<IAutoMovieResolvedRig, ...>` and `last`.
   * - Simplify inner calculations and approximation methods (algebra, recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, block solves, shared factors, stopping at tolerance, direct extrema, adaptive subdivision, interpolation, fits, discontinuities, exact fallback) | inapplicable | Delegates all calculation to `solve`.
   * - Final error check | used | Preserves bit-identical answers to uncached `solve` by checking `Object.is(props.second, before.second)` and `sameValue` on all non-rate inputs and initial pose, falling back to a fresh solve on any mismatch.
   * - Reuse (owners, keys, lifetimes, invalidation, release, no global caches) | unresolved | Play-scoped closure avoids module-level caches and `WeakMap`, but `layouts` grows unboundedly over distinct rig instances for the closure lifetime with no explicit release or eviction bound, and `last` holds only 1 slot. Owner: Kinematics (`pose-solve`).
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | No public unit test in `AutoMovieKinematicsPoseSolve.test.ts` proves hit/miss work counts for `bind({ kept: true })` vs `solve` on follow-up rate queries, alternating queries, or reentrant fallback; instancing and GPU are inapplicable. Owner: Kinematics (`pose-solve`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Scopes rig-layout and single-entry last-pose reuse to one compile-time play closure without global caches. Unsatisfied because `rounds === 0` misses bypass `layouts`, `reuse()` performs deep `sameValue` object copying/traversal, `layouts` has no retention bound or release, no work-count guard verifies reuse hits vs `solve`, and Engine CI `52459461403` is red. Owner: Kinematics (`pose-solve`).
   *
   * - satisfied: false
   */
  export function bind(options?: { readonly kept: boolean }): typeof solve {
    return options?.kept ? solvePose.prepare() : solve;
  }
}
