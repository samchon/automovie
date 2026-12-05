import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Where the pedestrian's legs stand, for the contact search.
 */
export interface IVehicleFrontLegs {
  /**
   * The hips joint, world metres.
   */
  hips: IAutoMovieVector3;

  /**
   * The legs' half depth along the car's travel, metres.
   */
  depth: number;

  /**
   * The legs' half spread across it, metres.
   */
  spread: number;
}
