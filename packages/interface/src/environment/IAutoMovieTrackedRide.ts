import type { IAutoMovieModel } from "../model/IAutoMovieModel";
import type { IAutoMovieMotionSpatialPath } from "../motion/command/movement/IAutoMovieMotionSpatialPath";
import type { IAutoMovieEnvironmentModelSource } from "./declaration/IAutoMovieEnvironmentModelSource";

/**
 * A path, its car at rest and its stations for a scoped scenic ride declaration.
 *
 * @todo Waits for the engine to drive the joints of any model by a schedule of
 *   targets. Then a jointed model with its schedule replaces this type.
 */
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
  /** The two rails under the car. */
  rail: IAutoMovieTrackedRide.IRail;
  /** The platform beside the car at every station. */
  platform: IAutoMovieTrackedRide.IPlatform;
}

/** The rails and platforms of a tracked ride. */
export namespace IAutoMovieTrackedRide {
  /** The section of the two rails and the distance between them, metres. */
  export interface IRail {
    /**
     * Distance between the rails' centre lines, wider than one rail.
     *
     * @exclusiveMinimum 0
     */
    readonly gauge: number;
    /**
     * Width of one rail.
     *
     * @exclusiveMinimum 0
     */
    readonly width: number;
    /**
     * Height of one rail.
     *
     * @exclusiveMinimum 0
     */
    readonly height: number;
  }

  /** The body of a platform, metres. */
  export interface IPlatform {
    /**
     * Least length along the track. Stations that share a platform lengthen it.
     *
     * @exclusiveMinimum 0
     */
    readonly length: number;
    /**
     * Usable width beside the car.
     *
     * @exclusiveMinimum 0
     */
    readonly width: number;
    /**
     * Thickness of the deck.
     *
     * @exclusiveMinimum 0
     */
    readonly thickness: number;
  }
}
