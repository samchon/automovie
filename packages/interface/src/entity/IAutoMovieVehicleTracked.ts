import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { IAutoMovieVehicle } from "./IAutoMovieVehicle";

/**
 * A vehicle steered by the speed difference of its two belts.
 *
 * @todo Not implemented: driving it throws until its body lands.
 */
export interface IAutoMovieVehicleTracked<Link extends string = string> {
  /** Selects a vehicle steered by the speed difference of its belts. */
  type: "tracked";

  /** From the root back to the belts' middle, metres, not negative. */
  rear: number;

  /** Between the belts' centrelines, metres, positive. */
  track: number;

  /** The belts, left then right. */
  belts: readonly [
    IAutoMovieVehicleTracked.IBelt<Link>,
    IAutoMovieVehicleTracked.IBelt<Link>,
  ];

  /** The sprockets, idlers and road wheels the belts turn. */
  wheels: IAutoMovieVehicle.IWheel<Link>[];
}

/** The parts of {@link IAutoMovieVehicleTracked}. */
export namespace IAutoMovieVehicleTracked {
  /** One belt. */
  export interface IBelt<Link extends string = string> {
    /** Its closed path in the root's rest frame, metres, running ahead on top. */
    path: readonly IAutoMovieVector3[];

    /** Its shoes' links, evenly spaced from the path's first vertex. */
    shoes: readonly Link[];
  }
}
