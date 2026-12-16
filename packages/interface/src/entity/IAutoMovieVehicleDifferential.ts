import type { IAutoMovieVehicle } from "./IAutoMovieVehicle";

/** A vehicle steered by the speed difference of its two driven wheels. */
export interface IAutoMovieVehicleDifferential<Link extends string = string> {
  /** Selects a vehicle steered by the speed difference of its driven wheels. */
  type: "differential";

  /**
   * Distance from the root back to the driven axle, metres; nonnegative. 0
   * for a root on the axle.
   *
   * @minimum 0
   */
  rear: number;

  /** The wheels, the driven pair included. */
  wheels: IAutoMovieVehicle.IWheel<Link>[];
}
