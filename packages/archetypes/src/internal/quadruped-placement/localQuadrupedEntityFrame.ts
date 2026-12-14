import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * A model-frame transform re-expressed in a link's rest frame.
 * @param link The link's rest frame in the model.
 * @param frame The transform in the model's frame.
 * @returns The same transform in the link's frame.
 */
export function localQuadrupedEntityFrame(
  link: IAutoMovieRigidTransform,
  frame: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    link.rotation,
  );
  return {
    position: AutoMovieCoreQuaternion.rotateVector(
      inverse,
      AutoMovieCoreVector3.subtract(frame.position, link.position),
    ),
    rotation: AutoMovieCoreQuaternion.multiply(inverse, frame.rotation),
  };
}
