import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * Keep normalization outside the same ordered world-times-inverse-rest product.
 */
function composed(
  world: IAutoMovieQuaternion,
  inverse: IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  return AutoMovieCoreQuaternion.normalize(
    AutoMovieCoreQuaternion.multiply(world, inverse),
  );
}

export { composed as composeHumanHandAlignment };
