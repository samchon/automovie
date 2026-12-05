import type { IHumanMersenneTwisterDrawn } from "../IHumanMersenneTwisterDrawn";
import type { IHumanMersenneTwisterState } from "../IHumanMersenneTwisterState";

import type { IDisc as IHumanArmConnectDisc } from "./IDisc";

/**
 * What a coordinate draws of a uniform sample.
 */
export interface IDraw {
  /**
   * Its uniform draw within its range; none for a coordinate of a disc.
   */
  real?: (state: IHumanMersenneTwisterState) => IHumanMersenneTwisterDrawn;

  /**
   * The disc it is one of two coordinates of; none for a coordinate of its
   * own.
   */
  disc?: IHumanArmConnectDisc;
}
