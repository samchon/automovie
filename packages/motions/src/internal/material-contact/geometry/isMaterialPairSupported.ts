import { type AutoMovieCorePhysicsGjkTypes } from "@automovie/core";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMaterialPairShape } from "./IMaterialPairShape";

/**
 * A shape's support mapping at a pose.
 */
export function isMaterialPairSupported(
  shape: IMaterialPairShape,
  pose: IAutoMovieRigidTransform,
): AutoMovieCorePhysicsGjkTypes.Support {
  return (direction: IAutoMovieVector3): IAutoMovieVector3 =>
    shape.support(pose, direction);
}
