import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IArmSwivelLimit } from "./IArmSwivelLimit";

/**
 * Swivels one joint refuses, degrees, within the turn from 0 to 360. An arc
 * across 0 is given as its two parts.
 */
export interface IArmSwivelRefusal {
  /** The joint that refuses them. */
  readonly joint: AutoMovieHumanoidBone;

  /** The first refused swivel, degrees. */
  readonly from: number;

  /** The last refused swivel, degrees. */
  readonly to: number;

  /**
   * The limits exceeded inside the arc, each with the greatest excess read at
   * the middle of a piece between two limit crossings.
   */
  readonly limits: readonly IArmSwivelLimit[];
}
