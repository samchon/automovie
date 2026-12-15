import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { FORWARD } from "../reference-frames/FORWARD";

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
        ? AutoMovieCoreBoneIndex.leftLowerLeg
        : AutoMovieCoreBoneIndex.rightLowerLeg
    ]!;
  const opened: number = side === "left" ? splay : -splay;
  return (
    posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
    heading?: number,
  ): IAutoMovieVector3 => {
    const { root, yaw }: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw"> = posture;
    const aim: number = (heading ?? yaw) + opened;
    const basis: IAutoMovieVector3 = AutoMovieCoreVector3.fromHeading(yaw);
    const front: IAutoMovieVector3 = Object.is(aim, yaw)
      ? basis : AutoMovieCoreVector3.fromHeading(aim);
    // Apply the two local points in world-frame order, including signed
    // zero at the forward axis's zero lateral coordinate.
    return {
      x: root.x + rest.x * basis.z + rest.z * basis.x + FORWARD.x * front.z + FORWARD.z * front.x,
      y: root.y + rest.y + FORWARD.y,
      z: root.z - rest.x * basis.x + rest.z * basis.z - FORWARD.x * front.x + FORWARD.z * front.z,
    };
  };
}
