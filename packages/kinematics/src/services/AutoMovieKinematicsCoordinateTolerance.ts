import type { IAutoMovieResolvedRig, IAutoMovieTolerance } from "@automovie/interface";

import { coordinateTolerance } from "../internal/least-work/coordinateTolerance";

/** Tell when two values of a coordinate are one. */
export namespace AutoMovieKinematicsCoordinateTolerance {
  /** What is asked. */
  export interface IProps {
    /** The rig to which the coordinate belongs. */
    readonly rig: IAutoMovieResolvedRig;

    /** Number of the coordinate in the rig. */
    readonly coordinate: number;

    /** The tolerance of the staging, or that of a statement laid over it. */
    readonly tolerance: IAutoMovieTolerance;
  }

  /**
   * Give the greatest difference of two values that count as one, in the unit of the
   * coordinate.
   *
   * A channel has the tolerance that it states. A coordinate in metres, degrees or
   * seconds has that of the staging, and any other a thousandth of its range. It is 0
   * where nothing bounds that range.
   */
  export function read({ rig, coordinate, tolerance }: IProps): number {
    return coordinateTolerance(rig, coordinate, tolerance);
  }
}
