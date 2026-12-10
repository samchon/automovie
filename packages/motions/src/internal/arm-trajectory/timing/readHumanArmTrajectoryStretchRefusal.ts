import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import {
  HUMAN_ARM_TRAJECTORY_TOLERANCE,
} from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IEvaluation as IHumanArmTrajectoryModelEvaluation } from "../human-arm-trajectory-model/IEvaluation";
import type { IWorst as IHumanArmTrajectoryModelWorst } from "../human-arm-trajectory-model/IWorst";
import type { IArm as IHumanArmTrajectoryArm } from "../human-arm-trajectory/IArm";
import type { IHumanArmTrajectoryStretchGrid } from "./IHumanArmTrajectoryStretchGrid";
import type { IHumanArmTrajectoryStretchRefusal } from "./IHumanArmTrajectoryStretchRefusal";
import type { IHumanArmTrajectoryStretchSolution } from "./IHumanArmTrajectoryStretchSolution";
import { closeHumanArmPaceDuration } from "./closeHumanArmPaceDuration";
import { prepareReadHumanArmPaceSlower } from "./prepareReadHumanArmPaceSlower";

/**
 * The refusal of a solve its frame-grid reading does not admit, in the plan's
 * own reading. A path that breaks anything but its speed (`placement`) is
 * refused for that: no longer span meets it. A path that breaks only its
 * speed is met by the same path over a longer span (Hollerbach 1984, "Dynamic
 * scaling of manipulator trajectories"), so its `duration` refusal names the
 * span its fastest probe's speed over the bound needs, read at the knots and
 * on the frame grid, and the solution it was reached at is told.
 * Parameter grid: The grid.
 * Parameter last: The unadmitted solve.
 * Returns: The refusal, and a `duration` refusal's solution.
 */
export function readHumanArmTrajectoryStretchRefusal(grid: IHumanArmTrajectoryStretchGrid, last: IHumanArmTrajectoryStretchSolution): IHumanArmTrajectoryStretchRefusal {
  const at: readonly number[] = last.context.times;
  const n: number = last.context.n;
  const span: number = at[n - 1]! - at[0]!;
  const reading: IHumanArmTrajectoryModelEvaluation = last.played.evaluation;
  const worst: IHumanArmTrajectoryModelWorst =
    reading.placement.value > HUMAN_ARM_TRAJECTORY_TOLERANCE
      ? reading.placement
      : reading.worst;
  const arms: string = last.problem.arms
    .map((a: IHumanArmTrajectoryArm): string => a.side)
    .join(" and ");
  if (worst.axis !== "duration")
    return {
      refusal: new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: worst.axis,
      value: worst.value,
      feasible: null,
      reason: `no path of the ${arms} arm over the action keeps the hand on its site, the arm clear and its speed within the law's own pace: ${worst.what}`,
      fix: "put the hand on a site its arm reaches with the body clear",
      }),
    };
  const atKnots: number | undefined =
    prepareReadHumanArmPaceSlower(last.context)(last.x);
  const displayed: number | undefined =
    prepareReadHumanArmPaceSlower(grid.fine)(last.played.x);
  if (atKnots === undefined || displayed === undefined)
    return {
      refusal: new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "duration",
        value: span,
        feasible: null,
        reason: `the path of the ${arms} arm cannot move through a span with the declared speed limits`,
        fix: "change the hand path or open a movement interval with a positive speed limit",
      }),
    };
  return {
    state: { times: [...at], x: last.x, penalty: last.penalty },
    refusal: new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "duration",
    value: span,
    feasible: {
      kind: "range",
      minimum: closeHumanArmPaceDuration(span * Math.max(atKnots, displayed)),
      maximum: null,
      unit: "s",
    },
    reason: `no path of the ${arms} arm over the action keeps the hand on its site, the arm clear and its speed within the law's own pace: ${worst.what}`,
    fix: "give the action more time",
    }),
  };
}
