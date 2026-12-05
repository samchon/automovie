import type {
  IAutoMovieContactReceipt,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** Cross-owner contact of fixed shapes, read through a sweep of their boxes. */
export interface IPhysicalGeometryPairSweep {
  /**
   * Bound every shape at its pose and list the cross-owner pairs that contact
   * may report.
   *
   * @param poses Pose of each shape, by shape index, kept until the last
   *   contact read of this sweep.
   * @returns Keys `first * shapes + second` with `first < second`, ascending,
   *   valid until the next sweep.
   */
  sweep(poses: readonly IAutoMovieRigidTransform[]): readonly number[];

  /**
   * Contact of a listed pair at zero prediction, equal to
   * `preparePhysicalGeometryContact` at the poses of the last sweep.
   */
  contact(
    first: number,
    second: number,
    t: number,
  ): IAutoMovieContactReceipt | null;
}
