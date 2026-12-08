import { AutoMovieEngineGravity } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The friction coefficient the bearing feet need, the horizontal over the
 * vertical ground reaction implied by the centre's acceleration.
 * Parameter acceleration: The centre of mass's acceleration, world m/s².
 * Parameter gravity: Gravitational acceleration, m/s²; standard when absent.
 * Returns: The required coefficient; infinite when the body is not pressed
 * onto the floor.
 */
export function required(
  acceleration: IAutoMovieVector3,
  gravity: number = AutoMovieEngineGravity.STANDARD,
): number {
  const vertical: number = gravity + acceleration.y;
  if (vertical <= 0) return Number.POSITIVE_INFINITY;
  return Math.hypot(acceleration.x, acceleration.z) / vertical;
}
