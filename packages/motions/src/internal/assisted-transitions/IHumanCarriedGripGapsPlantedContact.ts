import type { AutoMovieHumanoidRegion } from "@automovie/interface";

/*
 * Measure the current occupied wrists and, for a straddle, the knees against
 * their actual support.
 */

/**
 * A second planted bearer's support height fixes one further world
 * coordinate.
 */
export interface IHumanCarriedGripGapsPlantedContact {
  /**
   * Region on the borne body carried by this second support.
   */
  region: AutoMovieHumanoidRegion;
  /**
   * The second bearer's resting region height above the common floor, metres.
   */
  height: number;
}
