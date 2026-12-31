import type {
  IAutoMovieOrientedPlane,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A section plane and how it moves for each metre of a coordinate that rises with the station.
 *
 * The coordinate is the station itself, or the distance that the plane advances where the axis
 * passes the station at infinite speed.
 */
export interface ISectionRates {
  /** The plane at the station, in metres. */
  readonly frame: IAutoMovieOrientedPlane;

  /** Metres that the station moves for each metre of the coordinate, 0 at an infinite speed. */
  readonly station: 0 | 1;

  /** Metres that the origin moves for each metre of the coordinate. */
  readonly origin: IAutoMovieVector3;

  /** Change of the first chart axis, 1/m. */
  readonly x: IAutoMovieVector3;

  /** Change of the second chart axis, 1/m. */
  readonly y: IAutoMovieVector3;
}
