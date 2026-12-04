import type {
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";

/*
 * An origin's surface point in the world on a posture.
 * Parameter from: The origin.
 * Returns: The world point's reader, metres, at the posture whose root and
 * heading carry the origin.
 */
export function prepareHumanArmTargetPoint(
  from: IAutoMovieMotionHumanArmTarget.IOrigin,
): (
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
) => IAutoMovieVector3 {
  const point: IAutoMovieVector3 = from.point;
  return (
    posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  ): IAutoMovieVector3 =>
    prepareHumanFramePoint({ origin: posture.root, yaw: posture.yaw })(point);
}
