import type { IAutoMovieVector3 } from "@automovie/interface";

import { upperProjectileShapeDeparture } from "./upperProjectileShapeDeparture";

/**
 * The one-norm encloses the Euclidean norm using only directed additions.
 */
export function oneProjectileShapeDepartureNorm(
  vector: IAutoMovieVector3,
): number {
  return upperProjectileShapeDeparture(
    upperProjectileShapeDeparture(Math.abs(vector.x) + Math.abs(vector.y)) + Math.abs(vector.z),
  );
}
