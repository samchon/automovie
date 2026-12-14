import type { AutoMovieRingPlacement } from "@automovie/interface";

/**
 * One directed ring edge in plan.
 */
export interface IBuiltRouteFloorCut {
  /**
   * Where a plan point lies against the cut's ring.
   */
  place: (x: number, z: number) => AutoMovieRingPlacement;

  /**
   * Does the cut keep its rim on the floor, as the holes and the flights do?
   */
  rimmed: boolean;
}
