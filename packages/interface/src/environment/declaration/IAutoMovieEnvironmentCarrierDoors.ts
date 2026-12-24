import type { IAutoMovieEnvironmentOpeningFillModel } from "./IAutoMovieEnvironmentOpeningFillModel";

/** The doors of a stop and the wall that holds them. */
export interface IAutoMovieEnvironmentCarrierDoors {
  /**
   * The doors. Their aperture is what a body passes. They may reach behind the wall
   * toward the car, as leaves that slide there do. The wall stands so far off that
   * they keep the stop's `gap` from the car.
   */
  fill: IAutoMovieEnvironmentOpeningFillModel;

  /**
   * Thickness of the wall that holds them, metres.
   *
   * @exclusiveMinimum 0
   */
  wall: number;
}
