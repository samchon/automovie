import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { FORWARD } from "../reference-frames/FORWARD";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";

/**
 * A knee's bend hint: one metre ahead of the knee's rest place along a
 * heading, opened away from the midline by a splay. Pure.
 */
export function bendPrepareKnee(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  splay: number,
): (
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  heading?: number,
) => IAutoMovieVector3 {
  const rest: IAutoMovieVector3 =
    body.rest[
      side === "left"
        ? AutoMovieEngineBoneIndex.leftLowerLeg
        : AutoMovieEngineBoneIndex.rightLowerLeg
    ]!;
  const opened: number = side === "left" ? splay : -splay;
  return (
    posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
    heading: number = posture.yaw,
  ): IAutoMovieVector3 =>
    prepareHumanFramePoint({
      origin: prepareHumanFramePoint({
        origin: posture.root,
        yaw: posture.yaw,
      })(rest),
      yaw: heading + opened,
    })(FORWARD);
}
