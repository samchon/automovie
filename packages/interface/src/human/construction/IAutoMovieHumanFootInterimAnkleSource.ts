import type { IAutoMovieHumanFootSource } from "./IAutoMovieHumanFootSource";

/**
 * A real leg-family ankle capability, without claiming that its upper parent
 * is already complete.
 */
export interface IAutoMovieHumanFootInterimAnkleSource {
  /** Original physical ankle station, calibration mm. */

  ankleStation: number;

  /** Same retained distal authority with an explicit full-parent resolver. */

  source: IAutoMovieHumanFootSource.ISource;
}
