import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
    AutoMovieEngineVector3.add(
      p.pose.position,
      AutoMovieEngineQuaternion.rotateVector(p.pose.rotation, centre),
    );
}
