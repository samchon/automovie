import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieVehicle } from "./IAutoMovieVehicle";
import type { IAutoMovieVehicleRower } from "./IAutoMovieVehicleRower";

/**
 * A displacement hull.
 *
 * @todo Waits for the engine to roll bodies on contacts and to couple their
 *   joints. Then bodies, joints, contacts and couplings replace this type.
 */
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

  /** The rowers' places with their oars, when it is rowed; none when absent. */
  rowers?: readonly IAutoMovieVehicleRower<Link>[];

  /** Oars driven directly by the hull's stroke clock. */
  oars?: IAutoMovieVehicle.IOars<Link>;
}
