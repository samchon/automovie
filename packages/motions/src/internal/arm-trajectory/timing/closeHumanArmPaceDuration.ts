import { AutoMovieCoreMath } from "@automovie/core";

/**
 * Round the measured continuous duration outward in seconds.
 */
export function closeHumanArmPaceDuration(required: number): number {
  return AutoMovieCoreMath.adjacentFloat64(required, true);
}
