import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IHold as IPushSledCarryHold } from "./IHold";

/**
 * One current chest's yaw-only transform of the fixed arrival frame.
 */
export interface IFrame {
  /**
   * The shared floor turn from the arrival, around world +Y.
   */
  turn: IAutoMovieQuaternion;

  /**
   * Carry the arrival wrist/elbow by this actual chest frame, returning fresh
   * world-metre wrist/hint records with their original point heights.
   */
  hold: (hold: IPushSledCarryHold) => IPushSledCarryHold;
}
