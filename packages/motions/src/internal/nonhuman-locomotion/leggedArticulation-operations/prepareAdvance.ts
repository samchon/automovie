import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
    position: AutoMovieEngineVector3.add(
      parent.position,
      AutoMovieEngineQuaternion.rotateVector(parent.rotation, rest.position),
    ),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(parent.rotation, rest.rotation),
        rotation,
      ),
    ),
  });
}
