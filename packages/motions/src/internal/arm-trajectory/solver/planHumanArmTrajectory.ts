import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieResult,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { IEvaluation as IHumanArmTrajectoryModelEvaluation } from "../human-arm-trajectory-model/IEvaluation";
import { prepareRanged as humanArmTrajectoryModelPrepareRanged } from "../human-arm-trajectory-model/prepareRanged";
import type { IArm as IHumanArmTrajectoryArm } from "../human-arm-trajectory/IArm";
import type { IMirrorTold as IHumanArmTrajectoryMirrorTold } from "../human-arm-trajectory/IMirrorTold";
import type { IProblem as IHumanArmTrajectoryProblem } from "../human-arm-trajectory/IProblem";
import type { ISolved as IHumanArmTrajectorySolved } from "../human-arm-trajectory/ISolved";
import { prepareHumanArmHermite } from "../kinematics/prepareHumanArmHermite";
import { mirrorHumanArmTrajectory } from "../mirrorHumanArmTrajectory";
import { prepareHumanArmTrajectoryContext } from "../prepareHumanArmTrajectoryContext";
import type { IHumanArmTrajectoryKnotRates } from "../timing/IHumanArmTrajectoryKnotRates";
import type { IHumanArmTrajectoryStretchContext } from "../timing/IHumanArmTrajectoryStretchContext";
import type { IHumanArmTrajectoryStretchGrid } from "../timing/IHumanArmTrajectoryStretchGrid";
import type { IHumanArmTrajectoryStretchKnots } from "../timing/IHumanArmTrajectoryStretchKnots";
import type { IHumanArmTrajectoryStretchSolution } from "../timing/IHumanArmTrajectoryStretchSolution";
import type { IHumanArmTrajectoryTransports } from "../timing/IHumanArmTrajectoryTransports";
import type { IReadHumanArmTrajectoryStretch } from "../timing/IReadHumanArmTrajectoryStretch";
import { closeHumanArmPaceDuration } from "../timing/closeHumanArmPaceDuration";
import { isHumanArmTrajectoryStretchAdmitted } from "../timing/isHumanArmTrajectoryStretchAdmitted";
import { placeHumanArmTrajectoryKnots } from "../timing/placeHumanArmTrajectoryKnots";
import { prepareBoundedHumanArmKnotRates } from "../timing/prepareBoundedHumanArmKnotRates";
import { prepareHumanArmContinuousDuration } from "../timing/prepareHumanArmContinuousDuration";
import { prepareHumanArmTrajectoryTransports } from "../timing/prepareHumanArmTrajectoryTransports";
import { prepareSnapHumanArmTrajectory } from "../timing/prepareSnapHumanArmTrajectory";
import { readHumanArmTrajectoryStretchPlayback } from "../timing/readHumanArmTrajectoryStretchPlayback";
import type { IAdmittedHumanArmTrajectory } from "./IAdmittedHumanArmTrajectory";
import type { IHumanArmTrajectoryReading } from "./IHumanArmTrajectoryReading";
import { isHumanArmMirrorLeftFirst } from "./isHumanArmMirrorLeftFirst";
import { prepareHumanArmPrescribed } from "./prepareHumanArmPrescribed";
import { prepareHumanArmTrajectoryEvaluate } from "./prepareHumanArmTrajectoryEvaluate";
import { prepareHumanArmTrajectorySolved } from "./prepareHumanArmTrajectorySolved";
import { prepareKeyedHumanArmTransports } from "./prepareKeyedHumanArmTransports";
import { prepareReadHumanArmTrajectoryAdmission } from "./prepareReadHumanArmTrajectoryAdmission";
import { prepareTrackHumanArmHolds } from "./prepareTrackHumanArmHolds";
import { prepareUnseededHumanArmTrajectory } from "./prepareUnseededHumanArmTrajectory";
import { readHumanArmRestInside } from "./readHumanArmRestInside";
import { repairHumanArmFreeTiming } from "./repairHumanArmFreeTiming";
import { repairHumanArmTrajectory } from "./repairHumanArmTrajectory";
import { solveStationaryHumanArmHold } from "./solveStationaryHumanArmHold";

/**
 * Admit, retime or repair a laid path. With no laid path, fit the constrained
 * stations before laying the free intervals. Only the neighbourhood of a
 * placement failure can reach the trajectory optimiser.
 * It records in `told` whether it reads the mirror image, so `solve` can tell a
 * refusal in the author's names.
 * Parameter read: The problem on given waypoints' seconds.
 * Parameter times: The first knots' seconds, ascending, on the frame grid.
 * Parameter trajectory: A laid trajectory the model refused, when one was read.
 * Parameter readWarm: Retimes a prior solution only when a seed is needed.
 * Parameter stretches: Whether the span is its law's own, lengthened by a replan.
 * Parameter told: Set when the problem is solved in its mirror image.
 * Returns: Each arm's admitted trajectory, or the first terminal finding.
 */
export function planHumanArmTrajectory(
  read: (times: readonly number[]) => IHumanArmTrajectoryProblem,
  times: readonly number[],
  trajectory: IAdmittedHumanArmTrajectory | undefined,
  readWarm: (() => IAutoMovieMotionHumanArmTrajectory.IState | undefined) | undefined,
  stretches: boolean,
  told: IHumanArmTrajectoryMirrorTold,
): IAutoMovieResult<IHumanArmTrajectorySolved, IAutoMovieMotionError, null> {
  let warnings: readonly IAutoMovieMotionError[] | undefined;
  function solved(
    value: IHumanArmTrajectorySolved,
  ): IAutoMovieResult.ISuccess<IHumanArmTrajectorySolved, IAutoMovieMotionError> {
    return warnings === undefined
      ? { success: true, value }
      : { success: true, value, warnings };
  }
  function refused(
    error: IAutoMovieMotionError,
  ): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
    return {
      success: false,
      value: null,
      errors: [error],
      ...(warnings === undefined ? {} : { warnings }),
    };
  }
  // Reuse the geometric stations of the laid path. Where a laid path is
  // unavailable, allow a refinement between each pair of authored knots.
  const grid: readonly number[] =
    trajectory?.read.context.times ??
    times.flatMap((time: number, index: number): number[] => {
      const next: number | undefined = times[index + 1];
      if (next === undefined) return [time];
      const middle: number = time + (next - time) / 2;
      return middle > time && middle < next ? [time, middle] : [time];
    });
  const authored: IHumanArmTrajectoryProblem = trajectory?.read.problem ??
    read(grid);
  const flip: boolean = trajectory === undefined
    ? isHumanArmMirrorLeftFirst(authored)
    : trajectory.read.mirrored === true;
  told.flip = flip;
  const reading: IReadHumanArmTrajectoryStretch = flip
    ? (t: readonly number[]): IHumanArmTrajectoryProblem =>
        mirrorHumanArmTrajectory(read(t))
    : read;
  const problem: IHumanArmTrajectoryProblem = trajectory === undefined && flip
    ? mirrorHumanArmTrajectory(authored)
    : authored;
  const contextOf: IHumanArmTrajectoryStretchContext =
    trajectory?.read.of ??
    prepareHumanArmTrajectoryContext(
      problem.body,
      problem.arms.map(
        (arm: IHumanArmTrajectoryArm): AutoMovieHumanSide => arm.side,
      ),
    );
  const context: IHumanArmTrajectoryModelContext = trajectory?.read.context ??
    contextOf(problem);
  // The span's first instant is fixed: the arm the trajectory leaves from, as
  // the action is entered, which no solve moves. A rest inside a body is
  // refused at once, naming the instant: no path leaves it clear.
  const inside: IAutoMovieMotionError | undefined = readHumanArmRestInside(
    context,
    problem,
  );
  if (inside !== undefined) return refused(inside);
  // An earlier trajectory can suggest the constrained poses where no lay
  // exists, even if the changed sites prevent using that trajectory directly.
  type Seed = {
    state: IAutoMovieMotionHumanArmTrajectory.IState;
    curves: readonly ReturnType<ReturnType<typeof prepareHumanArmHermite>>[];
  };
  function prepareSeed(): Seed | undefined {
    const state: Seed["state"] | undefined = readWarm?.();
    if (state === undefined || state.x.length !== problem.arms.length)
      return undefined;
    return { state, curves: state.x.map(prepareHumanArmHermite(state.times)) };
  }
  const hasLayout: boolean = trajectory !== undefined;
  let prior: Seed | undefined;
  if (trajectory === undefined) {
    prior = prepareSeed();
    const proposed: number[][][] | undefined =
      prior?.curves.map((curve, a: number): number[][] => {
        const ranged: ReturnType<typeof humanArmTrajectoryModelPrepareRanged> =
          humanArmTrajectoryModelPrepareRanged(context, a);
        return grid.map((t: number): number[] => ranged(curve(t).coordinates));
      });
    const seeded: ReturnType<typeof prepareUnseededHumanArmTrajectory> = prepareUnseededHumanArmTrajectory(
      { problem, context, of: contextOf, ...(flip ? { mirrored: true } : {}) },
      proposed,
    );
    if (!seeded.success) return seeded;
    warnings = seeded.warnings;
    trajectory = seeded.value;
  }
  const fine: IHumanArmTrajectoryModelContext = trajectory.read.context;
  const evaluate: ReturnType<typeof prepareHumanArmTrajectoryEvaluate> =
    trajectory.read.evaluate;
  const whole: IHumanArmTrajectoryStretchGrid = {
    reading,
    contextOf,
    grid,
    fine,
  };
  if (trajectory.read.evaluation === undefined)
    trajectory = {
      ...trajectory,
      read: { ...trajectory.read, evaluation: evaluate(trajectory.read.x) },
    };
  const initialEvaluation: IHumanArmTrajectoryModelEvaluation = trajectory.read.evaluation!;
  if (initialEvaluation.worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE)
    return solved(repairHumanArmFreeTiming(trajectory.read) ?? {
      trajectories: trajectory.trajectories,
      state: { times: [...fine.times], x: trajectory.read.x, penalty: 0 },
    });
  const bounded: ReturnType<typeof prepareBoundedHumanArmKnotRates> =
    prepareBoundedHumanArmKnotRates(fine);
  const solvedAt: ReturnType<typeof prepareHumanArmTrajectorySolved> =
    prepareHumanArmTrajectorySolved(fine, bounded);
  const span: number = fine.times[fine.n - 1]! - fine.times[0]!;

  // Validate the actual interpolant on the original bases, moving sites,
  // swept obstacles and speed limits before playing a sparser path.
  function playKnots(
    knotted: IHumanArmTrajectoryStretchKnots,
    x: number[][][],
    penalty: number,
  ): IHumanArmTrajectorySolved | undefined {
    const rates: IHumanArmTrajectoryKnotRates =
      prepareBoundedHumanArmKnotRates(knotted.context)(x);
    const played: IHumanArmTrajectoryReading =
      prepareReadHumanArmTrajectoryAdmission(knotted.context, fine.times, evaluate)(
        x,
        rates,
      );
    const candidate: IHumanArmTrajectoryStretchSolution = {
      ...knotted,
      x,
      rates,
      evaluation: played.evaluation,
      penalty,
      played,
    };
    return isHumanArmTrajectoryStretchAdmitted(candidate)
      ? readHumanArmTrajectoryStretchPlayback(candidate)
      : undefined;
  }
  function paceRefusal(
    minimum: number | null,
    x: number[][][],
  ): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
    if (stretches && minimum !== null)
      told.state = { times: [...fine.times], x, penalty: 0 };
    return refused(toHumanMotionError({
      kind: "reach",
      axis: "duration",
      value: span,
      feasible: minimum === null ? null : {
        kind: "range",
        minimum: closeHumanArmPaceDuration(minimum),
        maximum: null,
        unit: "s",
      },
      reason: `the laid trajectory of the ${problem.arms.map((a: IHumanArmTrajectoryArm): string => a.side).join(" and ")} arm moves faster than the admitted pace`,
      fix: stretches ? "give the action more time" : "allow more time between the fixed action cues",
    }));
  }

  // Uniform dilation (Hollerbach 1984) covers every probe interval and
  // the continuous joint extrema. It is also an upper bound on the time
  // to ask for. TOPP-RA can approach zero speed just before a stop, making
  // its final constant-acceleration interval arbitrarily long.
  function slower(
    { x, evaluation }: IHumanArmTrajectoryReading,
    retimed?: number,
  ): ReturnType<typeof paceRefusal> {
    const factor: number = evaluation.paceRatios?.reduce(
      (largest: number, ratio: number): number => Math.max(largest, ratio), 1,
    ) ?? 1;
    if (!Number.isFinite(factor)) return paceRefusal(null, x);
    const uniform: number = Math.max(
      span * factor,
      prepareHumanArmContinuousDuration(fine, bounded)(x),
    );
    return paceRefusal(
      retimed === undefined ? uniform : Math.min(uniform, retimed),
      x,
    );
  }

  const laidTrajectory: IAdmittedHumanArmTrajectory = trajectory;
  function playRepaired(
    path: IHumanArmTrajectoryReading,
  ): IHumanArmTrajectorySolved {
    const rates = path.evaluation.materialRates ?? bounded(path.x);
    return repairHumanArmFreeTiming(laidTrajectory.read, path, rates, bounded) ??
      solvedAt(path.x, rates);
  }
  // A repair can clear the hold while leaving a fast transport elsewhere.
  // TOPP-RA needs the clear path, including any changed stations. Retiming
  // can move a hand into a moving obstacle, so check every constraint again.
  function retime(
    path: IHumanArmTrajectoryReading,
  ): ReturnType<typeof planHumanArmTrajectory> | IHumanArmTrajectoryReading {
    if (path.evaluation.worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE)
      return solved(playRepaired(path));
    // Try closed-form TOPP-RA transport retiming first when it can satisfy
    // the pace bound within the existing span without introducing placement
    // obstructions (zero SQP solves on clear gestures and reaches). Fall back
    // to local pace repair on the already-clear path before escalating.
    const retimed: IHumanArmTrajectoryTransports =
      prepareHumanArmTrajectoryTransports(fine)(path);
    let retimedEvaluation: IHumanArmTrajectoryModelEvaluation | undefined;
    if (retimed.success && retimed.ratio <= 1 && retimed.x !== path.x) {
      retimedEvaluation = evaluate(retimed.x);
      if (retimedEvaluation.worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE)
        return solved(playRepaired({ x: retimed.x, evaluation: retimedEvaluation }));
    }
    // A fixed cue has no later clock. A free layout can also remove a
    // local speed peak after clearance repair. Only a free waypoint on
    // a speeding interval can change that interval's travel. The repair
    // starts from the cleared path and checks placement again at both joins.
    if (
      !stretches ||
      fine.sites.some(
        (sites: typeof fine.sites[number]): boolean =>
          sites.some(
            (site: typeof sites[number], k: number): boolean =>
              k > 0 && k < fine.n - 1 && site === undefined && path.evaluation.failing[k]!,
          ),
      )
    ) {
      const smoothed: IHumanArmTrajectoryReading | undefined =
        repairHumanArmTrajectory(
          fine,
          {
            ...laidTrajectory,
            read: { ...laidTrajectory.read, ...path },
          },
          true,
        ).reading;
      if (smoothed !== undefined) return solved(playRepaired(smoothed));
    }
    if (!retimed.success) return slower(path);
    if (retimed.ratio > 1) return slower(path, span * retimed.ratio);
    if (retimedEvaluation === undefined) return slower(path);
    if (retimedEvaluation.placement.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE)
      return slower({ x: retimed.x, evaluation: retimedEvaluation });
    return { x: retimed.x, evaluation: retimedEvaluation };
  }
  if (initialEvaluation.placement.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE) {
    // A fixed cue cannot move in time. A detour between authored knots
    // can still be unnecessary (OMPL PathSimplifier::reduceVertices).
    if (!stretches && times.length < grid.length) {
      const knots: number[] = prepareSnapHumanArmTrajectory(grid)(times);
      const shortcut: IHumanArmTrajectorySolved | undefined = playKnots(
        placeHumanArmTrajectoryKnots(whole, knots),
        trajectory.read.x.map((arm) => knots.map((k) => arm[k]!)),
        0,
      );
      if (shortcut !== undefined) return solved(shortcut);
    }
    const timed: ReturnType<typeof retime> =
      retime({ x: trajectory.read.x, evaluation: initialEvaluation });
    if ("success" in timed) return timed;
    trajectory = {
      ...trajectory,
      refused: timed.evaluation.worst.term,
      read: { ...trajectory.read, ...timed },
    };
  }

  // A hold whose hand pose its law prescribes is tracked frame by frame
  // before anything is optimised (`prepareTrackHumanArmHolds`): it needs no
  // solve.
  const prescribed: (g: number) => boolean = prepareHumanArmPrescribed(fine);
  trajectory = prepareTrackHumanArmHolds(fine, prescribed, bounded)(
    trajectory,
    trajectory.read.evaluation!,
  );
  if (trajectory.admitted)
    return solved(repairHumanArmFreeTiming(trajectory.read) ?? {
      trajectories: trajectory.trajectories,
      state: { times: [...fine.times], x: trajectory.read.x, penalty: 0 },
    });

  // A failed placement can leave incompatible elbow branches even when
  // its largest excess is a site error. Only a supplied layout makes this
  // choice independent of the prior solution used to seed an unlaid path.
  const evaluation: IHumanArmTrajectoryModelEvaluation = trajectory.read.evaluation!;
  if (hasLayout && evaluation.placement.value > HUMAN_ARM_TRAJECTORY_TOLERANCE) {
    const steady = solveStationaryHumanArmHold(
      trajectory.read,
      bounded,
      solvedAt,
    );
    if (steady !== undefined) return solved(steady);
  }

  // An earlier plan's solution of this action, read on its own knots as it
  // stands, is the plan where the model admits it there and on the frame
  // grid.
  // A supplied layout can decide the retry on its own. Only now does it
  // need the old spline. Without a layout the proposal already built it.
  if (hasLayout) prior = prepareSeed();
  if (prior !== undefined) {
    const knotted: IHumanArmTrajectoryStretchKnots = placeHumanArmTrajectoryKnots(
      whole,
      prepareSnapHumanArmTrajectory(grid)(prior.state.times),
    );
    const c: IHumanArmTrajectoryModelContext = knotted.context;
    const seed: number[][][] = prior.curves.map(
      (curve, a: number): number[][] => {
        const ranged = humanArmTrajectoryModelPrepareRanged(c, a);
        return knotted.knots.map((g: number, k: number): number[] =>
          k === 0
            ? [...c.rest[a]!]
            : k === c.n - 1 && !c.open
              ? [...c.back[a]!]
              : ranged(curve(grid[g]!).coordinates),
        );
      },
    );
    const earlier: IHumanArmTrajectorySolved | undefined =
      playKnots(knotted, seed, prior.state.penalty);
    if (earlier !== undefined) return solved(earlier);
  }

  // The transports the trajectory still fails are keyed again in closed form
  // between its tracked holds (`prepareKeyedHumanArmTransports`) before
  // anything is optimised, also where an earlier solution was given and
  // refused as it stands: the laid trajectory is handed forward with it, and
  // the optimiser keeps a transport only where a key's admissible swivels are
  // empty (moveit2 `moveit_core/robot_state/src/cartesian_interpolator.cpp`,
  // `validateAndImproveInterval`: an IK state where an interval fails).
  const keyed: IHumanArmTrajectoryReading | undefined =
    evaluation.placement.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE
      ? { x: trajectory.read.x, evaluation }
      : prepareKeyedHumanArmTransports(fine, prescribed)(
          laidTrajectory.read.x,
          trajectory.read,
          evaluation,
        );
  // Tracking can shift defects outside the initial neighbourhood. Repair
  // only when the current path still fails placement.
  const repaired: ReturnType<typeof repairHumanArmTrajectory> =
    keyed === undefined
      ? repairHumanArmTrajectory(fine, trajectory)
      : { reading: keyed };
  const clear: IHumanArmTrajectoryReading | undefined = repaired.reading;
  if (clear !== undefined) {
    const timed: ReturnType<typeof retime> = retime(clear);
    if ("success" in timed) return timed;
    // The time map brought an otherwise clear arm into a moving
    // obstacle. Repair the new collision on this clock, keeping its
    // neighbours fixed. Admit only a full reading passing speed as
    // well as placement, including both joins of the repair.
    const joined: IHumanArmTrajectoryReading | undefined =
      repairHumanArmTrajectory(fine, {
        ...trajectory,
        read: { ...trajectory.read, ...timed },
      }).reading;
    return joined !== undefined &&
      joined.evaluation.worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE
      ? solved(playRepaired(joined))
      : slower(clear);
  }
  // The refusal reads the path the plan stands at; the repair's nearest
  // refused trial is told apart from it.
  const { axis, value, what }: IHumanArmTrajectoryModelEvaluation["placement"] = evaluation.placement;
  const nearest: IHumanArmTrajectoryModelEvaluation["placement"] | undefined =
    repaired.nearest?.()?.evaluation.placement;
  return refused(toHumanMotionError({
    kind: "reach",
    axis,
    ...(repaired.quadratic === undefined ? {} : { quadratic: repaired.quadratic }),
    ...(nearest === undefined
      ? {}
      : {
          nearest: {
            axis: nearest.axis,
            value: nearest.value,
            reason: nearest.what,
          },
        }),
    value,
    reason: what,
    fix: "give the obstructed span a clear waypoint or move its obstructing surface",
  }));
}
