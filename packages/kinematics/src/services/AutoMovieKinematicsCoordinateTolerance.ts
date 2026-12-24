import type {
  IAutoMovieResolvedRig,
  IAutoMovieTolerance,
} from "@automovie/interface";

import { coordinateAllowance } from "../internal/least-work/coordinateAllowance";
import { coordinateTolerance } from "../internal/least-work/coordinateTolerance";

/** Tell when two values of a coordinate are one, and when it is still within its range. */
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

  /**
   * Give the greatest way past the end of its range that counts as none, in the unit of the
   * coordinate.
   *
   * It is 0.001 rad for an angle of any rig. A slide has the tolerance of the staging for a
   * distance, and a channel what {@link read} gives. The check and the report of a movement
   * take the same number, so what is solved within it is never called a breach. It gives no
   * more room to a pose, whose bound stays the end of the range.
   */
  export function allowance({ rig, coordinate, tolerance }: IProps): number {
    return coordinateAllowance(rig, coordinate, tolerance);
  }
}
