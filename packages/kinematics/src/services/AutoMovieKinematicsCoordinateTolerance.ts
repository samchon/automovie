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

  /** Default staging clock tolerance (seconds), independent of local spatial extent. */
  export const DEFAULT_CLOCK_TOLERANCE: number = 0.001;

  /**
   * Compose Geometry-measured spatial and angular tolerances with the default staging clock
   * tolerance into a complete {@link IAutoMovieTolerance}.
   *
   * Returns `null` when the spatial measurement is `null` or either component is non-finite
   * or non-positive so callers report a `missing` tolerance finding instead of inventing one.
   */
  export function staging(
    spatial: Pick<IAutoMovieTolerance, "distance" | "angle"> | null,
  ): IAutoMovieTolerance | null {
    if (spatial === null) return null;
    const { distance, angle } = spatial;
    if (
      !(Number.isFinite(distance) && distance > 0) ||
      !(Number.isFinite(angle) && angle > 0)
    )
      return null;
    return {
      distance,
      angle,
      time: DEFAULT_CLOCK_TOLERANCE,
    };
  }

  /**
   * Give the greatest way past the end of its range that counts as none, in the unit of the
   * coordinate.
   *
   * A turn uses the requested angle up to one milliradian. A slide uses the distance
   * tolerance, and a channel what {@link read} gives. The check and the report of a movement
   * take the same number, so what is solved within it is never called a breach. It gives no
   * more room to a pose, whose bound stays the end of the range.
   */
  export function allowance({ rig, coordinate, tolerance }: IProps): number {
    return coordinateAllowance(rig, coordinate, tolerance);
  }
}
