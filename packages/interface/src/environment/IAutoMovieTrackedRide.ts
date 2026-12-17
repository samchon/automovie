import type { IAutoMovieModel } from "../model/IAutoMovieModel";
import type { IAutoMovieTrackPath } from "./IAutoMovieTrackPath";

/** A path, its car at rest and its stations for a scoped scenic ride module. */
export interface IAutoMovieTrackedRide {
  /** Spatial path in module-local metres, from the reusable path producer. */
  path: IAutoMovieTrackPath.IPrepared;
  /**
   * Rigid generated model with a side-facing boarding support and a named seat
   * or grip.
   */
  car: IAutoMovieModel;
  /**
   * Side threshold surface id of the car. Its local X must point to an
   * identifiable side of the car.
   */
  boarding: string;
  /**
   * Metres along the path at which the car stands.
   *
   * @minimum 0
   */
  rest: number;
  /** Metres along the path of each named station, on level boarding surfaces. */
  stops: Readonly<Record<string, number>>;
  /**
   * Rail-center spacing in metres, wider than the 0.1 m rail. Default 1.2.
   *
   * @exclusiveMinimum 0.1
   */
  gauge?: number;
}
