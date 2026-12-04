import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanArmGeometry, IAutoMovieVector3 } from "@automovie/interface";
import { prepareRelativeHumanArmShape } from "../../arm-shape/HumanArmShapes";
import type { HumanArmTrajectoryModel } from "../../../posture/internal/HumanArmTrajectoryModel";
import type { IHumanRelativePlace } from "../../../posture/internal/IHumanRelativePlace";

/**
 * A point at waypoint `there` carried into a shape's frame at `here`, and the
 * turn that carries a direction with it; the point and no turn where the
 * shape is not the same segment at both.
 * Parameter c: The context.
 * Parameter a: The arm.
 * Parameter here: The waypoint whose frame the point is carried into.
 * Parameter there: The waypoint the point is placed at.
 * Parameter shape: The shape's index in the frames at both.
 * Returns: The reader, at the point at `there`, world metres, of the point in
 * the frame at `here`, and the turn.
 */
export function prepareHumanArmSweepHalfStepCarry(
  c: HumanArmTrajectoryModel.IContext,
  a: number,
  here: number,
  there: number,
  shape: number,
): ReturnType<typeof prepareRelativeHumanArmShape> {
  const now: IAutoMovieMotionHumanArmGeometry.IShape | undefined =
    c.frames[a]![here]!.shapes[shape];
  const next: IAutoMovieMotionHumanArmGeometry.IShape | undefined =
    c.frames[a]![there]!.shapes[shape];
  if (
    here === there ||
    now === undefined ||
    next === undefined ||
    next.bone !== now.bone ||
    next.part !== now.part
  )
    return (p: IAutoMovieVector3): IHumanRelativePlace => ({
      point: p,
      turn: AutoMovieEngineQuaternion.identity(),
    });
  return prepareRelativeHumanArmShape(now, next);
}
