import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** Prepare a link's world frame from its parent's and its turn. */
export function prepareAdvance(
  rest: IAutoMovieRigidTransform,
): (
  parent: IAutoMovieRigidTransform,
  rotation: IAutoMovieQuaternion,
) => IAutoMovieRigidTransform {
  return (
    parent: IAutoMovieRigidTransform,
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieRigidTransform => ({
    position: AutoMovieCoreVector3.add(
      parent.position,
      AutoMovieCoreQuaternion.rotateVector(parent.rotation, rest.position),
    ),
    rotation: AutoMovieCoreQuaternion.normalize(
      AutoMovieCoreQuaternion.multiply(
        AutoMovieCoreQuaternion.multiply(parent.rotation, rest.rotation),
        rotation,
      ),
    ),
  });
}
