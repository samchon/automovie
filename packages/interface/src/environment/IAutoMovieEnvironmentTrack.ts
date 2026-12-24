import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieMotionSpatialPath } from "../motion/command/movement/IAutoMovieMotionSpatialPath";

/** The way of the cars of a carrier. Godot curve.cpp:1927–1962 distinguishes distance from elapsed time. */
export interface IAutoMovieEnvironmentTrack {
  /** Id of the carrier's entry. */
  readonly id: string;

  /** Track to world, in metres. */
  readonly frame: IAutoMovieRigidTransform;

  /** Carrier-local centre line and banking. */
  readonly path: IAutoMovieMotionSpatialPath;

  /** Compiled centre-line length in metres. */
  readonly length: number;

  /** Rest distance along the track in metres by car id. */
  readonly rest: Readonly<Record<string, number>>;

  /** Boarding distance along the track in metres by station id. */
  readonly stops: Readonly<Record<string, number>>;
}
