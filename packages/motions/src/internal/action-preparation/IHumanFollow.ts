import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IHumanTrackKeys } from "../prepared-tracks/IHumanTrackKeys";

/**
 * A chain that swings after its driver.
 */
export interface IHumanFollow {
  /**
   * The bone whose motion drives the chain.
   */
  driver: AutoMovieHumanoidBone;

  /**
   * The chain from the driver outward, each bone the child of the one before.
   */
  chain: readonly AutoMovieHumanoidBone[];

  /**
   * The natural frequency, hertz.
   */
  frequency: number;

  /**
   * The damping ratio.
   */
  damping: number;

  /**
   * The window it swings over, with its weight.
   */
  window: IHumanTrackKeys;
}
