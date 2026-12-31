import type {
  IAutoMovieMotionSpatialPath,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISpatialPathTable } from "../spatial-path/ISpatialPathTable";

/** The way of the cars of a carrier in its own frame. */
export interface ICarrierCourse {
  /** Length of a path in metres, or `null` for a line, which goes on both ways. */
  readonly length: number | null;

  /** Whether the end of the way is its start. */
  readonly closed: boolean;

  /** The frame of the way at a distance, `+Z` along it. */
  frame(distance: number): IAutoMovieRigidTransform;

  /** How the site of a car that runs on the way stands at a distance. */
  car(distance: number, coming?: boolean): IAutoMovieRigidTransform;

  /** The distance at which a point carried by a car comes nearest to a place. */
  nearest(place: IAutoMovieVector3, carried: IAutoMovieVector3): number;

  /** The way between two distances as a path whose own distances start at the first. */
  lay(from: number, to: number): {
    readonly path: IAutoMovieMotionSpatialPath;
    readonly table: ISpatialPathTable;
    readonly start: number;
  };
}
