import type { IAutoMovieModel } from "../model/IAutoMovieModel";
import type { IAutoMovieMotionSpatialPath } from "../motion/command/movement/IAutoMovieMotionSpatialPath";
import type { IAutoMovieEnvironmentModelSource } from "./declaration/IAutoMovieEnvironmentModelSource";

/** A path, its car at rest and its stations for a scoped scenic ride declaration. */
export interface IAutoMovieTrackedRide {
  /**
   * The track in ride-local metres, its banking as `tilt`. The motion that
   * carries the car runs on the same path.
   */
  path: IAutoMovieMotionSpatialPath;
  /**
   * Rigid generated model with a side-facing boarding support and a named seat
   * or grip, or a compiled or declared source.
   */
  car: IAutoMovieModel | IAutoMovieEnvironmentModelSource;
  /** Threshold surface id of the car, off its centre on one side. */
  boarding: string;
  /**
   * Metres along the path at which the car stands.
   *
   * @minimum 0
   */
  rest: number;
  /**
   * Metres along the path of each named station, on level boarding surfaces.
   * Stations at one place, such as a closed track's start and end, share a
   * platform.
   */
  stops: Readonly<Record<string, number>>;
  /**
   * Rail-center spacing in metres, wider than the 0.1 m rail. Default 1.2.
   *
   * @exclusiveMinimum 0.1
   */
  gauge?: number;
}
