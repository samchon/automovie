import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTarget,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A world frame of the quiet stance as an offset on one of its links.
 */
export function prepareOn(
  link: AutoMovieHumanoidBone,
  bone: IAutoMovieResolvedBone,
): (
  point: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
) => IAutoMovieMotionFrameTarget {
  const unturn: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    bone.worldRotation,
  );
  return (
    point: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieMotionFrameTarget => ({
    type: "offset",
    of: { type: "link", link },
    transform: {
      position: AutoMovieCoreQuaternion.rotateVector(
        unturn,
        AutoMovieCoreVector3.subtract(point, bone.worldPosition),
      ),
      rotation: AutoMovieCoreQuaternion.normalize(
        AutoMovieCoreQuaternion.multiply(unturn, rotation),
      ),
    },
  });
}
