import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    sample.placement.rotation,
  );
  return AutoMovieEngineQuaternion.rotateVector(
    inverse,
    AutoMovieEngineVector3.subtract(point, sample.placement.translation),
  );
}
