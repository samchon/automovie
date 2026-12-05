import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { Limb } from "./Limb";

/**
 * A limb a binding holds: its channel and the bones that end and bend it.
 */
export interface IBound {
  /**
   * The limb's channel.
   */
  limb: Limb;

  /**
   * The bone at its end: the hand or the foot, whose origin is the wrist or the
   * ankle.
   */
  end: AutoMovieHumanoidBone;

  /**
   * The bone at its middle joint: the forearm or the shin, whose origin is the
   * elbow or the knee.
   */
  middle: AutoMovieHumanoidBone;
}
