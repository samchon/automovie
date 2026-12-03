import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFrameLocal } from "../../posture/internal/prepareHumanFrameLocal";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * The frontal inclination that directs the upper trunk toward a target beside
 * the body: the target's lateral displacement from the hips over the
 * pelvis-to-shoulder lever, as the lowering's `lateral` takes it.
 * Parameter body: The body.
 * Parameter side: The reaching hand.
 * Returns: The reader of degrees, toward the target's side, at the standing
 * posture the target is read from and the target, world metres.
 */
export function prepareBendLowerLateralTilt(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  upright: IAutoMovieMotionHumanPosture,
  target: IAutoMovieVector3,
) => number {
  const hips: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
  const shoulder: IAutoMovieVector3 =
    body.rest[
      side === "left"
        ? AutoMovieEngineBoneIndex.leftUpperArm
        : AutoMovieEngineBoneIndex.rightUpperArm
    ]!;
  const across: number = hips.x;
  const lever: number = shoulder.y - hips.y;
  return (
    upright: IAutoMovieMotionHumanPosture,
    target: IAutoMovieVector3,
  ): number => {
    const local: IAutoMovieVector3 = prepareHumanFrameLocal({
      origin: upright.root,
      yaw: upright.yaw,
    })(target);
    return (Math.atan2(across - local.x, lever) * 180) / Math.PI;
  };
}
