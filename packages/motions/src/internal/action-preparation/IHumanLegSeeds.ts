import type { IAutoMovieSwivelSeed } from "@automovie/interface";

/**
 * Each leg's swivel and branch at a second; a leg without one has no goal or
 * no hinged fit there.
 */
export interface IHumanLegSeeds {
  /** The left leg's. */
  leftLeg?: IAutoMovieSwivelSeed;

  /** The right leg's. */
  rightLeg?: IAutoMovieSwivelSeed;
}
