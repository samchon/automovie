import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFrameLocal } from "../../posture/internal/humanFrameLocal";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * The frontal inclination that directs the upper trunk toward a target beside
 * the body: the target's lateral displacement from the hips over the
 * pelvis-to-shoulder lever, as the lowering's `lateral` takes it.
 * Parameter body: The body.
 * Parameter upright: The standing posture the target is read from.
 * Parameter target: The target, world metres.
 * Parameter side: The reaching hand.
 * Returns: Degrees, toward the target's side.
 */
export function bendLowerLateralTilt(
  body: IAutoMovieMotionHumanBody,
  upright: IAutoMovieMotionHumanPosture,
  target: IAutoMovieVector3,
  side: AutoMovieHumanSide,
): number {
  const hips: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
  const shoulder: IAutoMovieVector3 =
    body.rest[AutoMovieEngineBoneIndex[`${side}UpperArm`]]!;
  const local: IAutoMovieVector3 = humanFrameLocal(
    { origin: upright.root, yaw: upright.yaw },
    target,
  );
  return (Math.atan2(hips.x - local.x, shoulder.y - hips.y) * 180) / Math.PI;
}
