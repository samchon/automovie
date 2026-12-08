import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    link.rotation,
  );
  return {
    position: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(frame.position, link.position),
    ),
    rotation: AutoMovieEngineQuaternion.multiply(inverse, frame.rotation),
  };
}
