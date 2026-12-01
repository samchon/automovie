import type {
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanFramePoint } from "../../posture/internal/humanFramePoint";

/*
 * An origin's surface point in the world on a posture.
 * Parameter posture: The posture whose root and heading carry the origin.
 * Parameter from: The origin.
 * Returns: The world point, metres.
 */
export function humanArmTargetPoint(
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  from: IAutoMovieMotionHumanArmTarget.IOrigin,
): IAutoMovieVector3 {
  return humanFramePoint(
    { origin: posture.root, yaw: posture.yaw },
    from.point,
  );
}
