import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedAim,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePlacePreparedBone } from "../../prepared-track-sampling/preparePlacePreparedBone";

/**
 * Prepare the angle between an aimed axis and the line to its target, degrees.
 *
 * @param body The performer's body.
 * @param aim The chain, the axis in the aimed bone's frame and its point.
 */
export function prepareMeasureAimMiss(
  body: IAutoMovieMotionHumanBody,
  aim: Pick<IAutoMovieMotionHumanPreparedAim, "chain" | "axis" | "point">,
): (
  posture: IAutoMovieMotionHumanPosture,
  target: IAutoMovieVector3,
) => number {
  const place: ReturnType<typeof preparePlacePreparedBone> =
    preparePlacePreparedBone(body, aim.chain.at(-1)!.bone);
  return (
    posture: IAutoMovieMotionHumanPosture,
    target: IAutoMovieVector3,
  ): number => {
    const tip: IAutoMovieRigidTransform = place(posture);
    const from: IAutoMovieVector3 = aim.point === undefined
      ? tip.position
      : AutoMovieCoreRigidTransform.preparePoint(tip)(aim.point);
    return (
      (AutoMovieCoreVector3.angleBetween(
        AutoMovieCoreQuaternion.rotateVector(tip.rotation, aim.axis),
        AutoMovieCoreVector3.subtract(target, from),
      ) *
        180) /
      Math.PI
    );
  };
}
