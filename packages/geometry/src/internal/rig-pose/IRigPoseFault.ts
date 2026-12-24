import type { AutoMovieStagingUnit, IAutoMovieRigCoordinate } from "@automovie/interface";

/** A value of a pose that the rig does not take as it was stated. */
export interface IRigPoseFault {
  /**
   * Why: the rig has no such coordinate, the value lies outside of its own range, or it lies
   * beyond what it shares with others, which is the border of a ball or a range over a sum.
   */
  readonly reason: "name" | "range" | "shared";

  /** The coordinate as the pose names it. */
  readonly coordinate: IAutoMovieRigCoordinate;

  /** The value that was stated. */
  readonly value: number;

  /** The value that counts instead, or `null` when the rig has no such coordinate. */
  readonly taken: number | null;

  /** Least value at this pose, negative infinity without a bound, or `null` without a coordinate. */
  readonly least: number | null;

  /** Greatest value at this pose, infinity without a bound, or `null` without a coordinate. */
  readonly most: number | null;

  /** Unit of the values, or `null` without a coordinate. */
  readonly unit: AutoMovieStagingUnit | null;
}
