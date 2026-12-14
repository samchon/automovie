import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";

/**
 * A world point in a sample's model space.
 * @param sample The sample.
 * @param point The world point.
 * @returns The point in its model space.
 */
export function localEquineExpressionAdmission(
  sample: AutoMovieArchetypeRide.IPose<string, string>,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    sample.placement.rotation,
  );
  return AutoMovieCoreQuaternion.rotateVector(
    inverse,
    AutoMovieCoreVector3.subtract(point, sample.placement.translation),
  );
}
