import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieVehicle } from "./IAutoMovieVehicle";

/** A displacement hull. */
export interface IAutoMovieVehicleHull<Link extends string = string> {
  /** Selects a displacement hull. */
  type: "hull";

  /**
   * Points of the hull's bottom in the root's rest frame, metres: the support
   * points a ground fit floats on the water's surface. At least three, not
   * all on one line.
   *
   * @minItems 3
   */
  samples: IAutoMovieVector3[];

  /** The oars, when it is rowed; none when absent. */
  oars?: IAutoMovieVehicle.IOars<Link>;
}
