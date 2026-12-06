import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * An interior search target for selected nonbearing bones.
 */
export interface IHumanFitExteriorClearance {
  /**
   * The bones whose ordinary exterior pairs aim inside nonpenetration.
   */
  bones: readonly AutoMovieHumanoidBone[];

  /**
   * The solver precision, metres.
   */
  distance: number;
}
