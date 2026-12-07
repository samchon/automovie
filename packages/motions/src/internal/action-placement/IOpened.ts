import type { AutoMovieHumanLimb } from "@automovie/interface";

import type { IClosedLimbWindow } from "./IClosedLimbWindow";

/**
 * A limb whose goal the posture may leave open.
 */
export interface IOpened {
  /** The limb. */
  limb: AutoMovieHumanLimb;

  /** The windows in which it is closed. */
  windows: IClosedLimbWindow[];
}
