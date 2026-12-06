import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieRigidTransform, IAutoMovieQuaternion } from "@automovie/interface";

/**
 * `frame` expressed in `base`: `base⁻¹ · frame`.
 */
export function relative(
  base: IAutoMovieRigidTransform,
  frame: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    base.rotation,
  );
  return {
    position: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(frame.position, base.position),
    ),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(inverse, frame.rotation),
    ),
  };
}
