import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanColliders,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A placed segment's bounding-sphere centre.
 * Parameter part: Its part in the model.
 * Returns: The reader of the centre at the segment's placement, world metres.
 */
export function prepareCentre(
  part: IAutoMovieMotionHumanAuditTangleModel.IPart,
): (p: IAutoMovieMotionHumanColliders.IPlaced) => IAutoMovieVector3 {
  const { centre }: IAutoMovieMotionHumanAuditTangleModel.IPart = part;
  return (p: IAutoMovieMotionHumanColliders.IPlaced): IAutoMovieVector3 =>
    AutoMovieCoreVector3.add(
      p.pose.position,
      AutoMovieCoreQuaternion.rotateVector(p.pose.rotation, centre),
    );
}
