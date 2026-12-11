import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmTrajectory,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IHolds as IHumanArmSeedHolds } from "../clearance/human-arm-seed/IHolds";
import { prepareHolds as humanArmSeedPrepareHolds } from "../clearance/human-arm-seed/prepareHolds";
import { prepareSeed as humanArmSeedPrepareSeed } from "../clearance/human-arm-seed/prepareSeed";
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
import { HumanArmTrajectoryPaced } from "../timing/HumanArmTrajectoryPaced";
import type { IHumanArmTrajectoryKnotRates } from "../timing/IHumanArmTrajectoryKnotRates";
import type { IHumanArmTrajectoryStretchContext } from "../timing/IHumanArmTrajectoryStretchContext";
import type { IHumanArmTrajectoryStretchGrid } from "../timing/IHumanArmTrajectoryStretchGrid";
import type { IHumanArmTrajectoryStretchKnots } from "../timing/IHumanArmTrajectoryStretchKnots";
import type { IHumanArmTrajectoryStretchSolution } from "../timing/IHumanArmTrajectoryStretchSolution";
import type { IHumanArmTrajectoryTransports } from "../timing/IHumanArmTrajectoryTransports";
import type { IReadHumanArmTrajectoryStretch } from "../timing/IReadHumanArmTrajectoryStretch";
import { closeHumanArmPaceDuration } from "../timing/closeHumanArmPaceDuration";
import { isHumanArmTrajectoryStretchAdmitted } from "../timing/isHumanArmTrajectoryStretchAdmitted";
import { optimiseHumanArmTrajectoryStretch } from "../timing/optimiseHumanArmTrajectoryStretch";
import { placeHumanArmTrajectoryKnots } from "../timing/placeHumanArmTrajectoryKnots";
import { prepareBoundedHumanArmKnotRates } from "../timing/prepareBoundedHumanArmKnotRates";
import { prepareHumanArmContinuousDuration } from "../timing/prepareHumanArmContinuousDuration";
import { prepareHumanArmTrajectoryTransports } from "../timing/prepareHumanArmTrajectoryTransports";
import { prepareKnottedHumanArmTrajectoryContext } from "../timing/prepareKnottedHumanArmTrajectoryContext";
import { prepareReadHumanArmPaceSlower } from "../timing/prepareReadHumanArmPaceSlower";
import { prepareSnapHumanArmTrajectory } from "../timing/prepareSnapHumanArmTrajectory";
import { readHumanArmTrajectoryStretchPlayback } from "../timing/readHumanArmTrajectoryStretchPlayback";
import { readHumanArmTrajectoryStretchRefusal } from "../timing/readHumanArmTrajectoryStretchRefusal";
import type { IAdmittedHumanArmTrajectory } from "./IAdmittedHumanArmTrajectory";
import type { IHumanArmLaidTrajectoryRead } from "./IHumanArmLaidTrajectoryRead";
import type { IHumanArmTrajectoryReading } from "./IHumanArmTrajectoryReading";
import { isHumanArmMirrorLeftFirst } from "./isHumanArmMirrorLeftFirst";
import { prepareHumanArmPrescribed } from "./prepareHumanArmPrescribed";
import { prepareHumanArmTrajectoryEvaluate } from "./prepareHumanArmTrajectoryEvaluate";
import { prepareHumanArmTrajectorySolved } from "./prepareHumanArmTrajectorySolved";
import { prepareKeyedHumanArmTransports } from "./prepareKeyedHumanArmTransports";
import { prepareReadHumanArmTrajectoryAdmission } from "./prepareReadHumanArmTrajectoryAdmission";
import { prepareTraceHumanArmWaypoints } from "./prepareTraceHumanArmWaypoints";
import { prepareTrackHumanArmHolds } from "./prepareTrackHumanArmHolds";
import { readHumanArmRestInside } from "./readHumanArmRestInside";
import { repairHumanArmTrajectory } from "./repairHumanArmTrajectory";

/**
 * The work of `HumanArmTrajectory.solve`: one solve per span. A refused
 * trajectory's hold whose hand pose its law prescribes is first tracked frame by
 * frame on the swivel, the arm's one freedom there (Tolani, Goswami and Badler
 * 2000, section 3.2). An earlier solution admitted as it stands is the plan.
 * Otherwise the transports the laid trajectory still fails are keyed in closed
 * form, whether or not an earlier solution was given; only where that fails
 * are the hold poses solved before optimising the trajectory between them.
 * It records in `told` whether it reads the mirror image, so `solve` can tell a
 * refusal in the author's names.
 * Parameter read: The problem on given waypoints' seconds.
 * Parameter times: The first knots' seconds, ascending, on the frame grid.
 * Parameter trajectory: A laid trajectory the model refused, when one was read.
 * Parameter warm: An earlier solution of this action on this span's seconds.
 * Parameter stretches: Whether the span is its law's own, lengthened by a replan.
 * Parameter told: Set when the problem is solved in its mirror image.
 * Returns: Each arm's trajectory, in the problem's order, and the solution.
 * When no trajectory meets the constraints at its knots
 * and on the frame grid.
 */
export function planHumanArmTrajectory(
  read: (times: readonly number[]) => IHumanArmTrajectoryProblem,
  times: readonly number[],
  trajectory: IAdmittedHumanArmTrajectory | undefined,
  warm: IAutoMovieMotionHumanArmTrajectory.IState | undefined,
  stretches: boolean,
  told: IHumanArmTrajectoryMirrorTold,
): IHumanArmTrajectorySolved {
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
  const snap = prepareSnapHumanArmTrajectory(grid);
  const snapped: number[] = snap(times);
  const first: IHumanArmTrajectoryProblem = read(
    snapped.map((g: number): number => grid[g]!),
  );
  const flip: boolean = isHumanArmMirrorLeftFirst(first);
  told.flip = flip;
  const reading: IReadHumanArmTrajectoryStretch = flip
    ? (t: readonly number[]): IHumanArmTrajectoryProblem =>
        mirrorHumanArmTrajectory(read(t))
    : read;
  const problem: IHumanArmTrajectoryProblem = flip
    ? mirrorHumanArmTrajectory(first)
    : first;
  const contextOf: IHumanArmTrajectoryStretchContext =
    trajectory?.read.of ??
    prepareHumanArmTrajectoryContext(
      problem.body,
      problem.arms.map(
        (arm: IHumanArmTrajectoryArm): AutoMovieHumanSide => arm.side,
      ),
    );
  const fine: IHumanArmTrajectoryModelContext = trajectory?.read.context ?? contextOf(reading(grid));
  const whole: IHumanArmTrajectoryStretchGrid = {
    reading,
    contextOf,
    grid,
    fine,
  };
  const initial: IHumanArmTrajectoryStretchKnots = {
    knots: snapped,
    problem,
    context: prepareKnottedHumanArmTrajectoryContext(whole, snapped, problem),
  };
  // The span's first instant is fixed: the arm the trajectory leaves from, as
  // the action is entered, which no solve moves. A rest inside a body is
  // refused at once, naming the instant: no path leaves it clear.
  const inside: AutoMovieMotionHumanRefusal | undefined = readHumanArmRestInside(
    fine,
    problem,
  );
  if (inside !== undefined) throw inside;
  let evaluate:
    | ReturnType<typeof prepareHumanArmTrajectoryEvaluate>
    | undefined = trajectory?.read.evaluate;
  const bounded: ReturnType<typeof prepareBoundedHumanArmKnotRates> =
    prepareBoundedHumanArmKnotRates(fine);
  const solvedAt: ReturnType<typeof prepareHumanArmTrajectorySolved> =
    prepareHumanArmTrajectorySolved(fine, bounded);
  const span: number = fine.times[fine.n - 1]! - fine.times[0]!;
  function paceRefusal(minimum: number | null): AutoMovieMotionHumanRefusal {
    return new AutoMovieMotionHumanRefusal({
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
    });
  }

  // A laid trajectory that misses only its speed has the transports its
  // reading fails retimed along their own paths (TOPP-RA,
  // `prepareHumanArmTrajectoryTransports`): each transport's least duration
  // within every joint's velocity limit and the law's own pace, its time map
  // slowed to its span where the span holds it, the holds kept at their
  // instants (a held site moves with the clock), and the trajectory read again in
  // full. A length refusal keeps the path and describes the pace it needs.
  if (
    trajectory?.read.evaluation !== undefined &&
    trajectory.read.evaluation.placement.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE
  ) {
    const retimed: IHumanArmTrajectoryTransports = prepareHumanArmTrajectoryTransports(fine)(
      trajectory.read.x,
      trajectory.read.evaluation.failing,
    );
    if (retimed.success) {
      if (retimed.ratio <= 1) {
        const x: number[][][] = retimed.x;
        const evaluation: IHumanArmTrajectoryModelEvaluation =
          trajectory.read.evaluate(x);
        if (evaluation.worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE)
          return solvedAt(x);
        trajectory = {
          ...trajectory,
          refused: evaluation.worst.term,
          read: { ...trajectory.read, x, evaluation },
        };
      } else throw paceRefusal(span * retimed.ratio);
    }
    if (trajectory.read.evaluation!.placement.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE) {
      const x: number[][][] = trajectory.read.x;
      const factor: number | undefined = prepareReadHumanArmPaceSlower(fine)(x);
      throw paceRefusal(factor === undefined ? null :
        Math.max(span * factor, prepareHumanArmContinuousDuration(fine)(x)));
    }
  }

  // A hold whose hand pose its law prescribes is tracked frame by frame
  // before anything is optimised (`prepareTrackHumanArmHolds`): it needs no
  // solve.
  const prescribed: (g: number) => boolean = prepareHumanArmPrescribed(fine);
  const laidTrajectory: IAdmittedHumanArmTrajectory | undefined = trajectory;
  if (trajectory?.read.evaluation !== undefined) {
    trajectory = prepareTrackHumanArmHolds(fine, prescribed, bounded)(
      trajectory,
      trajectory.read.evaluation,
    );
    if (trajectory.admitted)
      return {
        trajectories: trajectory.trajectories,
        state: { times: [...fine.times], x: trajectory.read.x, penalty: 0 },
      };
  }

  // An earlier plan's solution of this action, read on its own knots as it
  // stands, is the plan where the model admits it there and on the frame
  // grid.
  let earlier: IHumanArmTrajectoryStretchSolution | undefined;
  if (warm !== undefined && warm.x.length === problem.arms.length) {
    const knotted: IHumanArmTrajectoryStretchKnots = placeHumanArmTrajectoryKnots(
      whole,
      snap(warm.times),
    );
    const c: IHumanArmTrajectoryModelContext = knotted.context;
    const seed: number[][][] = warm.x.map(
      (arm: readonly (readonly number[])[], a: number): number[][] => {
        const curve: ReturnType<typeof prepareHumanArmHermite> =
          prepareHumanArmHermite(warm.times, arm);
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
    const rates: IHumanArmTrajectoryKnotRates = prepareBoundedHumanArmKnotRates(c)(
      seed,
    );
    evaluate ??= prepareHumanArmTrajectoryEvaluate(fine);
    const played: IHumanArmTrajectoryReading =
      prepareReadHumanArmTrajectoryAdmission(c, fine.times, evaluate)(
        seed,
        rates,
      );
    earlier = {
      ...knotted,
      x: seed,
      rates,
      evaluation: played.evaluation,
      penalty: warm.penalty,
      played,
    };
    if (isHumanArmTrajectoryStretchAdmitted(earlier)) return readHumanArmTrajectoryStretchPlayback(earlier);
  }

  // The transports the trajectory still fails are keyed again in closed form
  // between its tracked holds (`prepareKeyedHumanArmTransports`) before
  // anything is optimised, also where an earlier solution was given and
  // refused as it stands: the laid trajectory is handed forward with it, and
  // the optimiser keeps a transport only where a key's admissible swivels are
  // empty (moveit2 `moveit_core/robot_state/src/cartesian_interpolator.cpp`,
  // `validateAndImproveInterval`: an IK state where an interval fails).
  if (
    trajectory !== undefined &&
    laidTrajectory !== undefined &&
    trajectory.read.evaluation !== undefined
  ) {
    const keyed: IHumanArmLaidTrajectoryRead | undefined =
      prepareKeyedHumanArmTransports(fine, prescribed)(
        laidTrajectory.read.x,
        trajectory.read,
        trajectory.read.evaluation,
      );
    if (keyed !== undefined) return solvedAt(keyed.x);
  }

  // Bound the repair from the authored trajectory. A tracking attempt can move
  // other frames and shift the defects beyond the original neighbourhood.
  if (trajectory?.read.evaluation !== undefined) {
    const evaluation = trajectory.read.evaluation;
    if (evaluation.placement.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE) {
      const factor = prepareReadHumanArmPaceSlower(fine)(trajectory.read.x);
      throw paceRefusal(factor === undefined ? null :
        Math.max(span * factor, prepareHumanArmContinuousDuration(fine)(trajectory.read.x)));
    }
    const repaired = repairHumanArmTrajectory(fine, trajectory, solvedAt);
    if (repaired !== undefined) return repaired;
    const { axis, value, what } = evaluation.placement;
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis,
      value,
      reason: what,
      fix: "give the obstructed span a clear waypoint or move its obstructing surface",
    });
  }

  // Establish feasible hold positions before planning a route. The earlier
  // iterate or the laid trajectory supplies seeds for the hold's IK; RRT-Connect
  // supplies the initial route when there is no earlier iterate.
  const from: IHumanArmTrajectoryStretchKnots = earlier ?? initial;
  const laid: number[][][] | undefined =
    trajectory === undefined
      ? undefined
      : prepareTraceHumanArmWaypoints(from.context)(trajectory.trajectories);
  const pinned: IHumanArmSeedHolds = humanArmSeedPrepareHolds(
    from.problem,
    from.context,
  )(earlier?.x ?? laid);
  const seed: number[][][] =
    earlier?.x ?? humanArmSeedPrepareSeed(from.context, fine)(pinned);
  const solved: IHumanArmTrajectoryStretchSolution = optimiseHumanArmTrajectoryStretch(
    whole,
    from,
    seed,
    earlier?.penalty,
    pinned,
    evaluate,
  );
  if (!isHumanArmTrajectoryStretchAdmitted(solved)) {
    const paceOnly: boolean =
      solved.played.evaluation.placement.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE &&
      solved.played.evaluation.worst.axis === "duration";
    const paced =
      stretches && paceOnly
        ? HumanArmTrajectoryPaced(whole, solved)
        : undefined;
    if (paced !== undefined) {
      told.state = paced.state;
      throw paced.refusal;
    }
    const { refusal, state } = readHumanArmTrajectoryStretchRefusal(
      whole,
      solved,
    );
    if (state !== undefined) told.state = state;
    throw refusal;
  }
  return readHumanArmTrajectoryStretchPlayback(solved);
}
